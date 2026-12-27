/**
 * calibrate.ts — CHẤM ĐIỂM CHÍNH APP: ghép "app dự báo gì" với "thực tế ra sao", rồi in ra
 * bảng đúng/sai và những ngày trượt để biết phải chỉnh chỗ nào.
 *
 * Ba nguồn sự thật, xếp theo độ tin cậy:
 *   1. Báo cáo thực địa của người dùng (file JSON xuất từ app) — chuẩn nhất, nhưng thưa.
 *   2. Nhãn vệ tinh Himawari (tools/verify_satellite.py) — dày đặc và tự động, nhưng MÙ khi
 *      có tầng mây cao che phía trên; những ngày đó bị loại khỏi phép chấm, không đoán bừa.
 *      Từ 03/12/2026: bảng chính chỉ dùng vệ tinh ở điểm đứng ≥ 2.400m (thấp hơn in riêng); bản chụp phải
 *      trước 04:00 ngày được chấm. Luật đầy đủ: scripts/truth-rules.ts + NHAT-KY-HIEU-CHINH.md (g65c8).
 *   3. (không dùng mô hình dự báo làm sự thật — đó chính là thứ đang bị đem ra chấm.)
 *
 * Chạy:
 *   npx vite-node scripts/calibrate.ts                          # dùng data/observations/
 *   npx vite-node scripts/calibrate.ts bao-cao-thuc-dia.json    # kèm báo cáo người dùng
 *   npx vite-node scripts/calibrate.ts --kem-nhan-yeu           # chấm cả nhãn Facebook độ tin thấp (để so)
 *
 * Từ 19/10/2026 có thêm nguồn giữa hai nguồn trên: nhãn tự động từ bài Facebook hằng ngày của người
 * làm du lịch tại chỗ (fb-auto-reports.json, xem AGENTS.md "Nhãn tự động từ Facebook"). Thứ bậc khi
 * cùng điểm + ngày: người đi ĐÈ Facebook ĐÈ vệ tinh. Số in ra tách theo nguồn.
 */
import { readdirSync, readFileSync, existsSync, writeFileSync } from 'fs';
import { MOUNTAIN_DB } from '../constants/mountains';
import { WORTH_GOING_SCORE, isWorthGoing } from '../services/cloudScoreEngine';
import { fbUsable, FB_MIN_CONFIDENCE } from './fb-auto';
import { discoverAgreement, DISCOVER_PROMOTE } from './fb-discover';
import { loadShadowCaptures, contrastLines } from './shadow-contrast';
import { snapshotBeforeDawn, snapshotShortLead, satelliteTruth, satelliteTruthLegacy, SAT_MAIN_MIN_ALT, dawnRank, stats, type Truth } from './truth-rules';

const DIR = 'data/observations';

interface Row {
  date: string; key: string; name: string;
  observerAlt?: number;
  truth: Truth; truthSrc: string; truthDetail: string;
  score: number; status: string; agreement: number;
  deltaH?: number | null; worthGoing?: boolean;   // có từ engine-2.8; bản chụp cũ không có
  perModel?: { model: string; score: number; status: string; cloudTop: number | null }[];
  engineVersion?: string;   // engine nào đã TẠO RA bản chụp — để cảnh báo số liệu cũ
  timeOfDay?: string;       // chỉ báo cáo người đi: để bản rạng sáng thắng bản ngoài rạng sáng
}

/** Trạng thái engine nào nghĩa là "ngắm được biển mây". FOG = chìm trong mây, KHÔNG tính. */
const SEA_STATUS = new Set(['STATIC', 'FLOWING', 'FLUCTUATING', 'ROLLING']);

function nameToKey(name: string): string | null {
  if (MOUNTAIN_DB[name]) return name;
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const t = norm(name);
  for (const [k, m] of Object.entries(MOUNTAIN_DB)) {
    if (norm(m.name) === t) return k;
    if ((m.aliases || []).some(a => norm(a) === t)) return k;
  }
  return null;
}

function main() {
  if (!existsSync(DIR)) throw new Error(`Chưa có thư mục ${DIR} — chạy snapshot-forecast.ts và verify_satellite.py trước.`);
  const files = readdirSync(DIR);

  // "app dự báo gì": date -> key -> {score,status,agreement}
  const fc: Record<string, Record<string, { score: number; status: string; agreement: number }>> = {};
  const lateSnapshots: string[] = [], shortLead: string[] = [];
  for (const f of files.filter(f => f.endsWith('-forecast.json'))) {
    const j = JSON.parse(readFileSync(`${DIR}/${f}`, 'utf-8'));
    if (!snapshotBeforeDawn(j.date, j.snapshotAt)) { lateSnapshots.push(j.date); continue; }
    if (snapshotShortLead(j.date, j.snapshotAt)) shortLead.push(j.date);
    fc[j.date] = Object.fromEntries(j.spots.map((s: any) => [s.key, { ...s, engineVersion: j.engineVersion }]));
  }

  const rows: Row[] = [];
  const skipped: string[] = [];

  // Nguồn 2 — vệ tinh. Hai bộ: `rows` theo luật mới (bảng chính + chẩn đoán), `frozen` theo luật CŨ
  // (mọi cao độ, SEA_MARGINAL = có) cho những giả thuyết đã đăng ký trước bằng định nghĩa đó.
  const frozen: Row[] = [];
  for (const f of files.filter(f => f.endsWith('-satellite.json'))) {
    for (const o of JSON.parse(readFileSync(`${DIR}/${f}`, 'utf-8'))) {
      const p = fc[o.date]?.[o.key];
      if (!p) { skipped.push(`${o.date} ${o.key}: không có bản chụp dự báo trước rạng sáng cho ngày này`); continue; }
      const old = satelliteTruthLegacy(o);
      if (old === null) { skipped.push(`${o.date} ${o.key}: vệ tinh không nhìn được xuống dưới (${o.verdict})`); continue; }
      const row: Row = { date: o.date, key: o.key, name: o.name,
        observerAlt: (p as any).observerAlt ?? o.observerAlt ?? MOUNTAIN_DB[o.key]?.elevation,
        truth: old, truthSrc: 'vệ tinh',
        truthDetail: `${o.verdict}, đỉnh mây ${o.cloudTopMedian_m ?? '—'}m`,
        score: p.score, status: p.status, agreement: p.agreement, perModel: (p as any).perModel,
        deltaH: (p as any).deltaH, worthGoing: (p as any).worthGoing,
        engineVersion: (p as any).engineVersion };
      frozen.push(row);
      const truth = satelliteTruth({ ...o, observerAlt: o.observerAlt ?? row.observerAlt });
      if (truth === null) { skipped.push(`${o.date} ${o.key}: vệ tinh không kết luận được (${o.verdict}, đỉnh mây ${o.cloudTopMedian_m ?? '—'}m)`); continue; }
      rows.push({ ...row, truth });
    }
  }
  // Báo cáo người nhìn đè vệ tinh ở CẢ hai bộ.
  const put = (row: Row) => {
    for (const set of [rows, frozen]) {
      const i = set.findIndex(x => x.date === row.date && x.key === row.key);
      if (i < 0) set.push(row);
      else if (set[i].truthSrc !== 'người đi' || dawnRank(row.timeOfDay) >= dawnRank(set[i].timeOfDay)) set[i] = row;
    }
  };

  // Nguồn 1 — báo cáo thực địa (ưu tiên: cùng điểm+ngày thì ĐÈ nhãn vệ tinh).
  // Đọc cả kho trong repo lẫn file người dùng truyền vào dòng lệnh.
  const repoReports = `${DIR}/field-reports.json`;
  const args = process.argv.slice(2);
  const withWeak = args.includes('--kem-nhan-yeu');

  // Nguồn 1,5 — nhãn tự động từ Facebook. Đè vệ tinh (người tại chỗ thấy được sương mỏng thung lũng
  // mà hồng ngoại 2km không thấy, xem 02/09), bị báo cáo người đi đè ở bước dưới.
  const fbFile = `${DIR}/fb-auto-reports.json`;
  const fbWeak: string[] = [];
  if (existsSync(fbFile)) {
    for (const r of JSON.parse(readFileSync(fbFile, 'utf-8'))) {
      if (!fbUsable(r) && !(withWeak && r.seaLevel !== 'UNKNOWN')) { fbWeak.push(`${r.date} ${r.spotKey} ${r.seaLevel} tin ${r.confidence}${r.needsReview ? ' cần người xem' : ''}`); continue; }
      if (r.timeOfDay && r.timeOfDay !== 'DAWN') continue;
      const p = fc[r.date]?.[r.spotKey];
      if (!p) { skipped.push(`${r.date} ${r.spotKey}: chưa chụp dự báo cho ngày này (nhãn Facebook)`); continue; }
      const truth: Truth = (r.seaLevel === 'BELOW' || r.seaLevel === 'AT_EYE') ? 'SEA' : 'NO_SEA';
      const row: Row = { date: r.date, key: r.spotKey, name: MOUNTAIN_DB[r.spotKey]?.name || r.locationName,
        observerAlt: (p as any).observerAlt ?? MOUNTAIN_DB[r.spotKey]?.elevation,
        truth,
        truthSrc: 'facebook', truthDetail: `${r.seaLevel}${r.thickness ? ' ' + r.thickness : ''} tin ${r.confidence} — "${r.evidence?.[0]?.text ?? ''}"`,
        score: p.score, status: p.status, agreement: p.agreement, perModel: (p as any).perModel,
        deltaH: (p as any).deltaH, worthGoing: (p as any).worthGoing, engineVersion: (p as any).engineVersion };
      put(row);
    }
  }

  const reportFiles = [...(existsSync(repoReports) ? [repoReports] : []), ...args.filter(a => !a.startsWith('--'))];
  for (const arg of reportFiles) {
    for (const r of JSON.parse(readFileSync(arg, 'utf-8'))) {
      const key = r.spotKey || nameToKey(r.locationName);
      if (!key) { skipped.push(`${r.date} ${r.locationName}: không map được về điểm trong thư viện`); continue; }
      // App chỉ dự báo RẠNG SÁNG. Quy tắc (sửa 12/11/2026 theo anh Phong, phiếu gaf51; bản cũ bỏ mọi báo cáo
      // không phải DAWN, đó là lựa chọn của một phiên AI 15/10, KHÔNG phải lời anh):
      //  - Thấy biển mây (BELOW/AT_EYE) lúc sáng muộn/trưa/chiều VẪN chấm: biển mây còn đó lúc ấy thì gần như chắc
      //    rạng sáng cũng có (nó không tự sinh ra giữa trưa), nên là bằng chứng "ngày đó có biển mây".
      //  - KHÔNG thấy (ABOVE/NONE/...) lúc sáng muộn/trưa/chiều thì KHÔNG chấm: mây tan sau rạng sáng nên không
      //    chứng minh rạng sáng không có.
      //  - NIGHT (đêm trước/sau) vẫn không chấm: lệch cả ngày so với dự báo rạng sáng (ca Tà Xùa 12/10, 23:29).
      const POS = r.seaLevel === 'BELOW' || r.seaLevel === 'AT_EYE';
      if (r.timeOfDay && r.timeOfDay !== 'DAWN' && !(POS && r.timeOfDay !== 'NIGHT')) {
        skipped.push(`${r.date} ${key}: quan sát lúc ${r.timeOfDay}${r.observedAt ? ' ' + r.observedAt : ''}, ${POS ? 'ban đêm' : 'không thấy biển mây ngoài rạng sáng không chứng minh được gì'} — không chấm`); continue;
      }
      const p = fc[r.date]?.[key];
      const score = r.predictedScore ?? p?.score;
      const status = r.predictedStatus ?? p?.status;
      if (score === undefined || status === undefined) {
        skipped.push(`${r.date} ${key}: không biết app đã dự báo gì (báo cáo không kèm điểm, cũng chưa chụp)`); continue;
      }
      const truth: Truth = (r.seaLevel === 'BELOW' || r.seaLevel === 'AT_EYE') ? 'SEA' : 'NO_SEA';
      const row: Row = { date: r.date, key, name: MOUNTAIN_DB[key]?.name || r.locationName, timeOfDay: r.timeOfDay,
        observerAlt: (p as any)?.observerAlt ?? MOUNTAIN_DB[key]?.elevation,
        truth,
        truthSrc: 'người đi', truthDetail: r.seaLevel + (r.duration === 'SHORT' ? ' (tan nhanh)' : '') + (r.note ? ` — "${r.note}"` : ''),
        score, status, agreement: p?.agreement ?? 0, perModel: (p as any)?.perModel,
        deltaH: (p as any)?.deltaH, worthGoing: (p as any)?.deltaH !== undefined ? (p as any)?.worthGoing : undefined,
        engineVersion: (p as any)?.engineVersion };
      put(row);
    }
  }

  // Tách vệ tinh ở điểm thấp ra khỏi bảng chính.
  const lowSat = rows.filter(r => r.truthSrc === 'vệ tinh' && !((r.observerAlt ?? 0) >= SAT_MAIN_MIN_ALT));
  const allRows = rows.slice();
  rows.splice(0, rows.length, ...allRows.filter(r => !lowSat.includes(r)));

  if (rows.length === 0) {
    console.log('Chưa có cặp (dự báo × sự thật) nào để chấm.\n');
    skipped.slice(0, 10).forEach(s => console.log('   bỏ qua: ' + s));
    console.log(`\nCần: (1) chạy snapshot-forecast.ts hằng ngày, (2) verify_satellite.py sau rạng sáng,`);
    console.log(`     (3) xuất báo cáo thực địa từ app rồi truyền vào lệnh này.`);
    return;
  }

  const evalOne = (label: string, predSea: (r: Row) => boolean, only?: Row[]) => {
    const s = stats(only ?? rows, predSea);
    const pc = (x: number) => Number.isNaN(x) ? '—' : `${(x * 100).toFixed(0)}%`;
    console.log(`\n  ${label}`);
    console.log(`    đúng ${pc(s.acc)}  |  bắt được ${pc(s.recall)} số ca CÓ biển mây  |  khi app báo có thì đúng ${pc(s.precision)}`);
    console.log(`    tỉ lệ nền ${pc(s.baseRate)}  |  đúng cân bằng ${pc(s.balanced)}  |  Peirce ${Number.isNaN(s.peirce) ? '—' : s.peirce.toFixed(2)}  |  ${s.days} ngày độc lập (${s.seaDays} ngày có biển mây)`);
    console.log(`    báo đúng có ${s.tp} · BỎ SÓT ${s.fn} · báo nhầm có ${s.fp} · báo đúng không ${s.tn}`);
    return { fn: s.fn, fp: s.fp };
  };

  console.log(`\n📊 Hiệu chuẩn CloudHunter — ${rows.length} cặp (dự báo × sự thật), `
    + `${rows.filter(r => r.truthSrc === 'người đi').length} từ người đi, `
    + `${rows.filter(r => r.truthSrc === 'facebook').length} từ nhãn Facebook${withWeak ? ' (KỂ CẢ nhãn yếu)' : ` (độ tin ≥ ${FB_MIN_CONFIDENCE})`}, `
    + `${rows.filter(r => r.truthSrc === 'vệ tinh').length} từ vệ tinh ở điểm đứng ≥ ${SAT_MAIN_MIN_ALT}m`);
  console.log(`   Bản chụp bị loại vì chụp sau 04:00 ngày được chấm (hoặc thiếu giờ chụp): ${lateSnapshots.length}${lateSnapshots.length ? ' (' + lateSnapshots.sort().join(', ') + ')' : ''};`
    + ` chụp muộn 01:00-04:00 vẫn chấm: ${shortLead.length}`);
  console.log(`   Vệ tinh ở điểm đứng < ${SAT_MAIN_MIN_ALT}m (${lowSat.length} cặp) KHÔNG nằm trong số chính, xem bảng chẩn đoán.`);

  evalOne(`Theo TRẠNG THÁI (STATIC/FLOWING/FLUCTUATING/ROLLING = có biển mây)`, r => SEA_STATUS.has(r.status));
  evalOne(`Theo NGƯỠNG ĐIỂM CŨ (>= ${WORTH_GOING_SCORE}/100 = khuyên đi) — chỉ để so sánh`, r => r.score >= WORTH_GOING_SCORE);
  // Luật "đáng đi" hiện hành (engine-2.8). Bản chụp cũ không có deltaH → không ước được ΔH,
  // luật này trả false ⇒ với dữ liệu cũ dòng dưới là cận DƯỚI của độ nhạy, không phải số thật.
  const oldRows = rows.filter(r => r.deltaH === undefined).length;
  // TÍNH LẠI từ nguyên liệu (status/agreement/ΔH) chứ KHÔNG đọc cờ worthGoing đã đóng băng
  // trong bản chụp: nếu đọc cờ cũ thì mọi thay đổi luật đều "không thấy tác dụng gì" trên
  // lịch sử — đúng cái bẫy đã mắc một lần khi thử siết ngưỡng ΔH.
  evalOne(`Theo LUẬT ĐÁNG ĐI hiện hành, tính lại trên lịch sử`
    + (oldRows ? ` — ${oldRows}/${rows.length} dòng từ bản chụp cũ thiếu ΔH, tính là KHÔNG khuyên` : ''),
    r => isWorthGoing({ status: r.status as any, agreement: r.agreement, deltaH: r.deltaH ?? null }));
  // MỨC "CHẮC ĂN" ĐANG THEO DÕI — CHƯA phải luật của app (14/10/2026).
  // Ngày 13/10 app khuyên đi đúng Tà Chì Nhù + Fansipan (người đi xác nhận, Fansipan có ảnh
  // Timemark 06:19) với điểm 66, và đo trên cả kho thì "đáng đi ∧ điểm ≥ 65" đúng ~53% so với
  // ~7,5% của luật hiện hành. Nhưng 7/8 ca trúng đến từ CÙNG một buổi sáng 13/10 — chỉ 2 ngày
  // độc lập. Đổi luật app trên 2 ngày là đúng kiểu overfit đã ghi trong AGENTS.md. Nên chỉ in ra
  // đây để mỗi ngày tự cộng mẫu; số NGÀY độc lập trong các ca trúng là con số phải nhìn trước.
  const STRONG_SCORE = 65;
  const strongPred = (r: Row) => isWorthGoing({ status: r.status as any, agreement: r.agreement, deltaH: r.deltaH ?? null })
    && r.score >= STRONG_SCORE;
  evalOne(`Mức "CHẮC ĂN" đang theo dõi: đáng đi ∧ điểm ≥ ${STRONG_SCORE} (CHƯA dùng trong app — xem AGENTS.md 29/10)`, strongPred);
  const highAltRows = rows.filter(r => (r.observerAlt ?? 0) >= SAT_MAIN_MIN_ALT);
  const lowAltRows = rows.filter(r => (r.observerAlt ?? 0) < SAT_MAIN_MIN_ALT);
  if (highAltRows.length) evalOne(`   └ mức ≥ ${STRONG_SCORE}, riêng đỉnh ≥ 2.400m (${highAltRows.length} cặp)`, strongPred, highAltRows);
  if (lowAltRows.length) evalOne(`   └ mức ≥ ${STRONG_SCORE}, riêng điểm < 2.400m, chỉ người nhìn (${lowAltRows.length} cặp)`, strongPred, lowAltRows);
  if (lowSat.length) evalOne(`   ⚠️ CHẨN ĐOÁN, không phải điểm của app: luật đáng đi so với vệ tinh ở điểm < ${SAT_MAIN_MIN_ALT}m (vệ tinh hầu như mù sương thung lũng)`,
    r => isWorthGoing({ status: r.status as any, agreement: r.agreement, deltaH: r.deltaH ?? null }), lowSat);
  // Cùng luật, tách theo NGUỒN sự thật — vệ tinh mù sương mỏng thung lũng (02/09), Facebook chỉ có
  // vài điểm và người đăng làm dịch vụ; số gộp che mất chỗ từng nguồn nói khác nhau.
  for (const src of ['người đi', 'facebook', 'vệ tinh']) {
    const sub = rows.filter(r => r.truthSrc === src);
    if (sub.length) evalOne(`   └ luật đáng đi, riêng nguồn ${src} (${sub.length} cặp)`,
      r => isWorthGoing({ status: r.status as any, agreement: r.agreement, deltaH: r.deltaH ?? null }), sub);
  }
  // NGUỒN BÓNG FB_DISCOVER (g148e, 30/11/2026, luật chốt trước trong NHAT-KY-HIEU-CHINH.md): bài FB tìm qua Google ở
  // mọi nơi, đã qua cổng lọc bán hàng/ảnh không ngày ở bộ thu. In RIÊNG, không đè, không trộn vào số chính.
  // WEB_DISCOVER (g521f, 27/12/2026): YouTube, báo, Threads, TikTok, Instagram - cùng cổng, cùng luật thăng hạng, in riêng.
  for (const [srcName, file, label] of [['FB_DISCOVER', 'fb-discover-reports.json', 'fb khám phá'], ['WEB_DISCOVER', 'web-discover-reports.json', 'web khám phá']]) {
    const discFile = `${DIR}/${file}`;
    if (!existsSync(discFile)) continue;
    const disc = JSON.parse(readFileSync(discFile, 'utf-8'));
    const discRows: Row[] = [];
    for (const r of disc) {
      if (!fbUsable(r) || (r.timeOfDay && r.timeOfDay !== 'DAWN')) continue;
      const p = fc[r.date]?.[r.spotKey];
      if (!p) continue;
      discRows.push({ date: r.date, key: r.spotKey, name: MOUNTAIN_DB[r.spotKey]?.name || r.locationName,
        observerAlt: (p as any).observerAlt ?? MOUNTAIN_DB[r.spotKey]?.elevation,
        truth: (r.seaLevel === 'BELOW' || r.seaLevel === 'AT_EYE') ? 'SEA' : 'NO_SEA', truthSrc: label,
        truthDetail: `${r.seaLevel} tin ${r.confidence}`, score: p.score, status: p.status, agreement: p.agreement,
        perModel: (p as any).perModel, deltaH: (p as any).deltaH, worthGoing: (p as any).worthGoing,
        engineVersion: (p as any).engineVersion });
    }
    console.log(`\n  🔍 NGUỒN BÓNG ${srcName}: ${disc.length} nhãn, ${discRows.length} đủ tin + có bản chụp (không trộn vào số trên)`);
    if (discRows.length) evalOne(`   └ luật đáng đi, riêng nguồn bóng ${srcName} (${discRows.length} cặp)`,
      r => isWorthGoing({ status: r.status as any, agreement: r.agreement, deltaH: r.deltaH ?? null }), discRows);
    const pct = (x: number) => Number.isNaN(x) ? '—' : `${(x * 100).toFixed(0)}%`;
    const a = discoverAgreement(disc, rows.filter(r => r.truthSrc === 'người đi' || r.truthSrc === 'facebook'));
    console.log(`    khớp có/không với người đi + FB_AUTO: ${a.agree}/${a.pairs.length} (${pct(a.rate)}), ${a.days} ngày độc lập`
      + `  ⇒ ${a.ready ? 'ĐỦ điều kiện ĐỀ XUẤT trộn (anh duyệt)' : `chưa đủ (cần ≥ ${DISCOVER_PROMOTE.MIN_PAIRS} cặp, ≥ ${DISCOVER_PROMOTE.MIN_AGREE * 100}%, ≥ ${DISCOVER_PROMOTE.MIN_DAYS} ngày)`}`);
    const bh = a.pairs.filter(p => p.seller);
    console.log(`      trong đó nhãn chỉ từ bài bán hàng/tổng hợp: khớp ${bh.filter(p => p.agree).length}/${bh.length}`);
    for (const x of a.pairs.filter(x => !x.agree)) console.log(`      ✗ ${x.date} ${x.key}: khám phá ${x.discover}, tin cậy ${x.truth}`);
    const s = discoverAgreement(disc, allRows.filter(r => r.truthSrc === 'vệ tinh'));
    console.log(`    khớp với vệ tinh (chỉ tham khảo, vệ tinh mù sương thung lũng): ${s.agree}/${s.pairs.length} (${pct(s.rate)})`);
  }
  const strongDays = new Set(rows.filter(r => strongPred(r) && r.truth === 'SEA').map(r => r.date));
  console.log(`    ca trúng đến từ ${strongDays.size} NGÀY độc lập: ${[...strongDays].sort().join(', ') || '—'}`
    + (strongDays.size < 5 ? '  ⚠️  <5 ngày — chưa đủ để đổi luật' : ''));

  // NGÀY DIỆN RỘNG (20/10/2026) — chấm theo NGÀY, không theo điểm. Hai giả thuyết, ngưỡng chốt hôm đặt ra
  // (từ 13, 18, 19/10, tức trong mẫu), từ 20/10 trở đi mới là phép thử thật:
  //   A. bản chụp tối hôm trước có ≥ 4 đỉnh "đáng đi ∧ điểm ≥ 65"  ⇒ ngày nhiều đỉnh có biển mây
  //   B. Sa Pa 05h (regional-days.json): gió 850 ≤ 3 km/h, mưa 0-6h ≤ 0,3mm, T−Td 2m ≤ 0,3°C, khí áp 24h không giảm
  // Sự thật "diện rộng" = ≥ 4 điểm có biển mây (mọi nguồn, đã đè theo thứ bậc). Ngày nhìn được < 15 điểm
  // mà chưa tới 4 điểm có thì là KHÔNG RÕ, không tính là âm tính. Đừng chỉnh các số này theo kết quả.
  const WIDE_PEAKS = 4, WIDE_TRUTH = 4, WIDE_MIN_SEEN = 15, WIDE_IN_SAMPLE_END = '2026-10-19';
  const regFile = `${DIR}/regional-days.json`;
  const reg = existsSync(regFile) ? JSON.parse(readFileSync(regFile, 'utf-8')).days : {};
  const predB = (d: string): boolean | null => {
    const s = reg[d]?.SAPA;
    return s ? s.wind850 <= 3 && s.rainNight <= 0.3 && s.dpd2m <= 0.3 && s.dmsl24 >= 0 : null;
  };
  // C (phiếu g9518, 14/11/2026): "tầng thấp bão hoà + nghịch nhiệt có nắp, khô trên nắp". CHỐT từ mô tả ngày 14/11,
  // đừng chỉnh theo kết quả: MỘT cụm bất kỳ có rh925 ≥ 90, T−Td 2m ≤ 1, lapse 850-700 ≤ 5, rh700 ≤ 40, gió 850 ≤ 10, mưa đêm ≤ 0,3.
  const predC = (d: string): boolean | null => reg[d] ? Object.values(reg[d] as Record<string, any>).some((c: any) =>
    c.rh925 >= 90 && c.dpd2m <= 1 && c.lapse850_700 <= 5 && c.rh700 <= 40 && c.wind850 <= 10 && c.rainNight <= 0.3) : null;
  const cDays = Object.keys(reg).sort().filter(d => predC(d));
  // D (phiếu g1a01, 14/11/2026): "đêm quang đầu tiên sau đợt mưa/âm u, diện rộng". CHỐT trước khi chấm, đừng chỉnh:
  // một cụm bật khi đêm quang trên cao (mid, high <= 20%, mưa đêm <= 0,3) + >= 2/3 ngày trước "ướt" (mưa >= 1mm hoặc
  // mây tầng giữa >= 80%) + rh700 <= 40; ngày bật khi >= 3/4 cụm bật. Chi tiết: scripts/post-rain-clearing-study.py.
  const regDays = Object.keys(reg).sort();
  const wetDay = (c: any) => (c.rainNight + c.rainPrevAfternoon) >= 1 || c.midNight >= 80;
  const predD = (d: string): boolean | null => {
    const i = regDays.indexOf(d);
    if (i < 3 || !reg[d]) return null;
    let on = 0, known = 0;
    for (const [k, c] of Object.entries(reg[d] as Record<string, any>)) {
      const prev = [1, 2, 3].map(j => reg[regDays[i - j]]?.[k]).filter(Boolean);
      if (prev.length < 3) continue;
      known++;
      if (c.midNight <= 20 && c.highNight <= 20 && c.rainNight <= 0.3 && c.rh700 <= 40 && prev.filter(wetDay).length >= 2) on++;
    }
    return known >= 3 ? on >= 3 : null;
  };
  const dDays = regDays.filter(d => predD(d));
  const wideRows = Object.keys(fc).sort().map(d => {
    const peaks = Object.values(fc[d]).filter((s: any) => s.score >= STRONG_SCORE
      && isWorthGoing({ status: s.status, agreement: s.agreement, deltaH: s.deltaH ?? null })).length;
    const day = frozen.filter(r => r.date === d);
    const sea = day.filter(r => r.truth === 'SEA').length;
    const truth: boolean | null = sea >= WIDE_TRUTH ? true : day.length >= WIDE_MIN_SEEN ? false : null;
    return { d, peaks, seen: day.length, sea, truth, a: peaks >= WIDE_PEAKS, b: predB(d), c: predC(d) };
  });
  // Cho phân tích ngoài (scripts/capped-fog-study.py): sự thật theo ngày, cùng định nghĩa trên.
  // Cho phân tích ngoài: từng dòng (điểm-ngày) đã ghép sự thật, kể cả trạng thái engine.
  if (process.env.DUMP_ROWS) writeFileSync(process.env.DUMP_ROWS, JSON.stringify(allRows.map(({ perModel, ...r }) => r)));
  // Cho thẻ "Biển mây diện rộng" (07/12/2026, g4788): mỗi điểm, trong các NGÀY DIỆN RỘNG THẬT (cùng định nghĩa ở trên),
  // có biển mây bao nhiêu ngày. Chỉ ĐẾM, không đổi luật/ngưỡng. Điểm đo bằng vệ tinh nên chủ yếu điểm >= 2400 m.
  if (process.env.DUMP_WIDE_SPOTS) {
    const wideTrue = new Set(wideRows.filter(w => w.truth === true).map(w => w.d));
    const by: Record<string, { name: string; alt: number; sea: number; n: number }> = {};
    for (const r of frozen.filter(r => wideTrue.has(r.date))) {
      const e = (by[r.key] ??= { name: r.name, alt: r.observerAlt, sea: 0, n: 0 });
      e.n++; if (r.truth === 'SEA') e.sea++;
    }
    writeFileSync(process.env.DUMP_WIDE_SPOTS, JSON.stringify({ version: 'wide-spots-v1', wideDays: wideTrue.size,
      dateRange: [...wideTrue].sort().filter((_, i, a) => i === 0 || i === a.length - 1), spots: by }, null, 1));
  }
  if (process.env.DUMP_WIDE_DAYS) writeFileSync(process.env.DUMP_WIDE_DAYS, JSON.stringify(wideRows.map(({ d, seen, sea, truth }) => ({ d, seen, sea, truth }))));
  const score = (pick: (w: typeof wideRows[0]) => boolean | null, set: typeof wideRows) => {
    let tp = 0, fp = 0, fn = 0, tn = 0;
    for (const w of set) {
      const p = pick(w);
      if (w.truth === null || p === null) continue;
      if (w.truth) p ? tp++ : fn++; else p ? fp++ : tn++;
    }
    return `báo đúng ${tp} · bỏ sót ${fn} · báo nhầm ${fp} · đúng không ${tn}`;
  };
  console.log(`\n  NGÀY DIỆN RỘNG (≥ ${WIDE_TRUTH} điểm có biển mây) — chấm theo ngày, CHƯA dùng trong app`);
  console.log(`    (giữ luật vệ tinh CŨ như lúc đăng ký. A dùng bản chụp thật; B, C, D tính trên regional-days = dữ liệu gần phân tích, KHÔNG phải dự báo tối hôm trước)`);
  for (const [lbl, set] of [['trong mẫu ≤ ' + WIDE_IN_SAMPLE_END, wideRows.filter(w => w.d <= WIDE_IN_SAMPLE_END)],
    ['NGOÀI MẪU (phép thử thật)', wideRows.filter(w => w.d > WIDE_IN_SAMPLE_END)]] as const) {
    console.log(`    ${lbl}:  A (≥ ${WIDE_PEAKS} đỉnh ≥ ${STRONG_SCORE}) ${score(w => w.a, set)}`);
    console.log(`    ${' '.repeat(lbl.length)}   B (Sa Pa lặng, khô đêm, bão hoà)  ${score(w => w.b, set)}`);
    console.log(`    ${' '.repeat(lbl.length)}   C (nắp + khô trên cao, chốt 14/11)  ${score(w => w.c, set)}`);
  }
  console.log(`    C bật ${cDays.length}/${Object.keys(reg).length} ngày của bảng vùng: ${cDays.join(', ') || '—'}`
    + (cDays.length < 5 ? '  ⚠️  <5 ngày - chưa kiểm được, chờ thêm mẫu' : ''));
  console.log(`    D (đêm quang đầu sau mưa, chốt 14/11) bật ${dDays.length}/${regDays.length} ngày: ${dDays.join(', ') || '—'}`
    + (dDays.length < 5 ? '  ⚠️  <5 ngày - chưa kiểm được, chờ thêm mẫu' : ''));
  // C trên DỰ BÁO THẬT (cờ capWatch lưu trong bản chụp từ khi có services/capWatch.ts, 14/11/2026). Ngưỡng đóng băng.
  {
    const withCap = frozen.filter(r => (fc[r.date]?.[r.key] as any)?.capWatch);
    const hit = withCap.filter(r => (fc[r.date][r.key] as any).capWatch.tier === 'MATCH');
    const hitDays = new Set(hit.map(r => r.date));
    const seaOf = (xs: Row[]) => xs.filter(r => r.truth === 'SEA').length;
    console.log(`    C trên dự báo thật: ${withCap.length} cặp có cờ, MATCH ${hit.length} cặp (${hitDays.size} ngày: ${[...hitDays].sort().join(', ') || '—'})`
      + (hit.length ? `; trong MATCH có biển mây ${seaOf(hit)}/${hit.length}, ngoài MATCH ${seaOf(withCap) - seaOf(hit)}/${withCap.length - hit.length}` : '')
      + (hitDays.size < 5 ? '  ⚠️  <5 ngày MATCH - chưa kết luận được' : ''));
  }
  const shown = wideRows.filter(w => w.a || w.b || w.truth || w.d > WIDE_IN_SAMPLE_END);
  console.log(`    ngày đáng xem (A hoặc B bật, hoặc diện rộng thật, hoặc ngoài mẫu):`);
  for (const w of shown) console.log(`      ${w.d}  A ${String(w.peaks).padStart(2)} đỉnh${w.a ? ' ✓' : '  '}  B ${w.b === null ? '—' : w.b ? '✓' : '·'}`
    + `   thật: ${w.sea}/${w.seen} điểm có  ⇒ ${w.truth === null ? 'không rõ' : w.truth ? 'DIỆN RỘNG' : 'không'}`);

  // …và app THỰC SỰ đã khuyên gì lúc đó (cờ lưu trong bản chụp) — hai dòng lệch nhau nghĩa là
  // luật đã đổi kể từ lần chụp.
  const withFlag = rows.filter(r => r.worthGoing !== undefined);
  if (withFlag.length) {
    const tp = withFlag.filter(r => r.worthGoing && r.truth === 'SEA').length;
    const fp = withFlag.filter(r => r.worthGoing && r.truth !== 'SEA').length;
    console.log(`\n  App ĐÃ khuyên đi lúc chụp (cờ lưu trong bản chụp, ${withFlag.length} dòng): `
      + `báo đúng ${tp} · báo nhầm ${fp}`);
  }

  // Mô hình nào đúng? — bảng này là căn cứ để sau này quyết định có nên trọng số hoá mô hình.
  const SOURCES = ['người đi', 'facebook', 'vệ tinh'];
  const perModel: Record<string, Record<string, { hit: number; n: number }>> = {};
  for (const r of rows) {
    for (const pm of r.perModel || []) {
      const s = ((perModel[pm.model] ||= {})[r.truthSrc] ||= { hit: 0, n: 0 });
      s.n++;
      if ((r.truth === 'SEA') === SEA_STATUS.has(pm.status)) s.hit++;
    }
  }
  const pmRows = Object.entries(perModel).sort(([a], [b]) => a.localeCompare(b));
  if (pmRows.length) {
    console.log(`\n  TỪNG MÔ HÌNH đúng bao nhiêu cặp, tách theo nguồn (chưa đủ số liệu để trọng số hoá, chỉ để theo dõi):`);
    for (const [m, v] of pmRows) console.log(`     ${m.padEnd(26)} ${SOURCES.filter(x => v[x]).map(x => `${x} ${v[x].hit}/${v[x].n}`).join(' · ')}`);
    const stale = rows.filter(r => r.engineVersion && r.engineVersion < 'engine-2.4').length;
    if (stale > 0) {
      console.log(`     ⚠️  ${stale}/${rows.length} dòng đến từ bản chụp engine ≤2.3, thời điểm mà GFS được`);
      console.log(`        cộng thêm +8 "lớp biên đêm mỏng" trong 92% số ca còn ICON/UKMO không bao giờ có`);
      console.log(`        biến đó. Phần chênh lệch giữa GFS và các mô hình khác vì thế CÓ PHẦN là do`);
      console.log(`        thiên vị của engine, không thuần tuý là mô hình giỏi hơn. Thiên vị đã bỏ ở`);
      console.log(`        engine-2.4 — chỉ tin bảng này sau khi đủ ngày chụp bằng engine ≥2.4.`);
    }
  }

  // ĐỐI CHỨNG skyradar.vn (phiếu gcc29, 19/11/2026): phán quyết của họ KHÔNG là nhãn, chỉ so bên nào đúng hơn
  // trên cùng các cặp có sự thật. Luật ghép (bản chụp trước 03:00, khung 05-07h) chốt trong scripts/shadow-contrast.ts.
  contrastLines(rows.map(r => ({ date: r.date, key: r.key, name: r.name, truth: r.truth, truthSrc: r.truthSrc,
    truthDetail: r.truthDetail, status: r.status, oursSea: SEA_STATUS.has(r.status),
    oursWorth: isWorthGoing({ status: r.status as any, agreement: r.agreement, deltaH: r.deltaH ?? null }) })),
  loadShadowCaptures()).forEach(l => console.log(l));

  const misses = rows.filter(r => r.truth === 'SEA' && !SEA_STATUS.has(r.status));
  const alarms = rows.filter(r => r.truth === 'NO_SEA' && SEA_STATUS.has(r.status));
  if (misses.length) {
    console.log(`\n  ❌ BỎ SÓT (thực tế có, app không báo) — đây là chỗ cần chỉnh trước:`);
    misses.slice(0, 20).forEach(r => console.log(
      `     ${r.date} ${r.name.slice(0, 28).padEnd(30)} app: ${r.score}/100 ${r.status.padEnd(12)} · thật: ${r.truthDetail} [${r.truthSrc}]`));
  }
  if (alarms.length) {
    console.log(`\n  ⚠️  BÁO NHẦM (app báo có, thực tế không):`);
    alarms.slice(0, 20).forEach(r => console.log(
      `     ${r.date} ${r.name.slice(0, 28).padEnd(30)} app: ${r.score}/100 ${r.status.padEnd(12)} · thật: ${r.truthDetail} [${r.truthSrc}]`));
  }
  if (fbWeak.length) console.log(`\n  Nhãn Facebook KHÔNG chấm (độ tin < ${FB_MIN_CONFIDENCE} hoặc cần người xem; --kem-nhan-yeu để chấm thử): ${fbWeak.length}\n     ${fbWeak.join('\n     ')}`);
  if (skipped.length) {
    console.log(`\n  (bỏ qua ${skipped.length} mục không chấm được — ${skipped.length && skipped[0]})`);
  }
}

main();
