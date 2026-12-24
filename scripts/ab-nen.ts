/**
 * ab-nen.ts - đợt "mặt đất mô hình" (phiếu g8962, đăng ký trước trong NHAT-KY-HIEU-CHINH.md 25/12/2026).
 *   npx --no-install vite-node scripts/ab-nen.ts <file-đệm.json> --soi    cơ chế của các ca FOG, KHÔNG tính luật mới
 *   npx --no-install vite-node scripts/ab-nen.ts <file-đệm.json> --cham   chấm N0, N1 so với engine hiện tại, toàn kho
 * File đệm là đệm của ab-fog.ts; dòng còn thiếu thì tải bù, thiếu nữa thì KHÔNG chấm.
 * Luật thử là phép biến đổi các mực áp suất TRƯỚC khi đưa vào engine: không sửa cloudScoreEngine.
 */
if (typeof (globalThis as any).localStorage === 'undefined') {
  const mem = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
}
import { readFileSync, writeFileSync } from 'fs';
import { MOUNTAIN_DB } from '../constants/mountains';
import { addDaysStr, aggregateDayModel, makeHourlyBlock, HOURLY_VARS, OBSERVER_VARS, WeatherModelId } from '../services/weatherService';
import { valleyElevationsForAll } from '../services/rankingService';
import { scoreOneModel, combineModels, isWorthGoing, levelAtObserver, observerInCloud } from '../services/cloudScoreEngine';
import { SAT_MAIN_MIN_ALT } from './truth-rules';
import { fogRows, FogRow, snapWorth } from './fog-rows';
import { dropUnderground, terrainFollowing } from './model-terrain';

const CACHE = process.argv.slice(2).find(a => a.endsWith('.json'));
if (!CACHE) throw new Error('Thiếu đường dẫn file đệm');
const UNTIL = '2026-12-24';
const MODELS: WeatherModelId[] = ['gfs_seamless', 'icon_seamless', 'ukmo_seamless'];
const id = (r: { date: string; key: string }) => r.date + r.key;
const G: Record<string, Record<string, number>> = JSON.parse(readFileSync('data/engine-study/model-terrain.json', 'utf-8')).oLuoi;
const VARIANTS = ['cu', 'N0', 'N1'] as const;
type V = typeof VARIANTS[number];
/** Ngày đã xem kỹ để nghĩ ra giả thuyết: cả ngày 24/12 không tính là lợi ích. */
const INSPIRED_DATE = '2026-12-24';

const all = fogRows(UNTIL).rows;
const human = (r: FogRow) => r.src !== 'vệ tinh';
const satMain = (r: FogRow) => !human(r) && r.alt >= SAT_MAIN_MIN_ALT;
const raw: Record<string, any> = JSON.parse(readFileSync(CACHE, 'utf-8'));

async function fill() {
  const need = all.filter(r => (human(r) || satMain(r)) && !(id(r) in raw));
  const valleys = need.length ? await valleyElevationsForAll() : {};
  for (const date of [...new Set(need.map(r => r.date))]) {
    const keys = need.filter(r => r.date === date).map(r => r.key), spots = keys.map(k => MOUNTAIN_DB[k]);
    const get = async (elev: number[], vars: readonly string[]) => {
      const res = await fetch(`https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=${spots.map(s => s.lat.toFixed(4)).join(',')}&longitude=${spots.map(s => s.lon.toFixed(4)).join(',')}`
        + `&elevation=${elev.join(',')}&hourly=${vars.join(',')}&models=${MODELS.join(',')}&start_date=${addDaysStr(date, -1)}&end_date=${date}&timezone=Asia%2FBangkok`, { signal: AbortSignal.timeout(90000) });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 140)}`);
      const d: any = await res.json(); return Array.isArray(d) ? d : [d];
    };
    const v = await get(keys.map(k => Math.round(valleys[k])), HOURLY_VARS), o = await get(spots.map(s => s.elevation), OBSERVER_VARS);
    if (v.length !== keys.length || o.length !== keys.length) throw new Error('phản hồi thiếu vị trí');
    keys.forEach((key, i) => {
      const per: any = {}, vb = makeHourlyBlock(v[i].hourly), ob = makeHourlyBlock(o[i].hourly), mt = MOUNTAIN_DB[key];
      for (const m of MODELS) { const d = aggregateDayModel(vb, ob, m, date, addDaysStr(date, -1)); if (d) per[m] = d; }
      raw[date + key] = { ctx: { valleyElevation: Math.round(valleys[key]), observerAlt: mt.elevation, zone: mt.zone, lat: mt.lat }, per };
    });
    writeFileSync(CACHE!, JSON.stringify(raw));
    console.log(`tải bù ${date}: ${keys.join(', ')}`);
  }
  const lack = all.filter(r => (human(r) || satMain(r)) && !Object.keys(raw[id(r)]?.per ?? {}).length);
  if (lack.length) throw new Error(`còn thiếu ${lack.length} dòng, không chấm`);
}

const pct = (a: number, b: number) => `${a}/${b}${b ? ` (${Math.round(100 * a / b)}%)` : ''}`;
const cloudy = (l: any) => l && ((Number.isFinite(l.cc) && l.cc >= 45) || (Number.isFinite(l.rh) && l.rh >= 90));

function soi(rows: FogRow[]) {
  // Mỗi mô hình FOG được xếp cơ chế: A = mặt mây > chỗ đứng 250 m; B = cổng chỗ đứng (mực đọc nằm trên hay dưới chân); K = khác.
  const groups: [string, FogRow[]][] = [
    ['CÓ biển mây, bản chụp báo FOG và sót', rows.filter(r => human(r) && r.truth && r.snap.status === 'FOG' && !snapWorth(r.snap))],
    ['CÓ biển mây, sót vì lý do khác', rows.filter(r => human(r) && r.truth && r.snap.status !== 'FOG' && !snapWorth(r.snap))],
    ['CÓ biển mây, bản chụp khuyên đi', rows.filter(r => human(r) && r.truth && snapWorth(r.snap))],
    ['KHÔNG biển mây (người đi + FB)', rows.filter(r => human(r) && !r.truth)],
    ['vệ tinh >= 2400 m, CÓ', rows.filter(r => satMain(r) && r.truth)],
    ['vệ tinh >= 2400 m, KHÔNG', rows.filter(r => satMain(r) && !r.truth)],
  ];
  for (const [label, s] of groups) {
    let n = 0, fog = 0, A = 0, Bd = 0, Bu = 0, K = 0, under = 0, gV = 0, gO = 0, near = 0, wetAbove = 0; const list: string[] = [];
    for (const r of s) for (const [m, d] of Object.entries<any>(raw[id(r)].per)) {
      const { ctx } = raw[id(r)], g = G[r.key][m], x = scoreOneModel(m as WeatherModelId, d, ctx, r.date);
      n++; if (g > ctx.valleyElevation + 200) gV++; if (g > ctx.observerAlt) gO++;
      const up = (d.levels ?? []).filter((l: any) => l.h >= ctx.observerAlt).sort((a: any, b: any) => a.h - b.h)[0];
      if (cloudy(up)) wetAbove++;
      if (x.status !== 'FOG') continue;
      fog++;
      let h: number | null = null;
      if (x.cloudTop !== null && ctx.observerAlt - x.cloudTop < -250) { A++; h = x.cloudTop - 150; }
      else if (x.cloudTop !== null && observerInCloud(d, ctx)) { h = levelAtObserver(d, ctx, 250)!.h; h < ctx.observerAlt ? Bd++ : Bu++; }
      else K++;
      if (h !== null && h < g) under++; else if (h !== null && h - g <= 300) near++;
      if (h !== null && h - g <= 300) list.push(`${r.date} ${r.key} ${m} mực ${h} đất ${g}`);
    }
    console.log(`\n${label}: ${s.length} điểm-ngày, ${n} lượt mô hình`);
    console.log(`  đất mô hình cao hơn đáy > 200 m ${pct(gV, n)}, cao hơn chỗ đứng ${pct(gO, n)}; mực ngay TRÊN chỗ đứng có mây ${pct(wetAbove, n)}`);
    console.log(`  FOG ${pct(fog, n)}: A mặt mây trên đầu ${pct(A, fog)}, B cổng đọc mực dưới chân ${pct(Bd, fog)}, B mực trên/ngang ${pct(Bu, fog)}, khác ${pct(K, fog)}`);
    console.log(`  mực quyết định nằm DƯỚI đất mô hình ${pct(under, fog)}, trong 300 m trên đất mô hình ${pct(near, fog)}`);
    for (const l of list) console.log(`    ${l}`);
  }
}

function cham(rows: FogRow[]) {
  const run = (r: FogRow, v: V) => {
    const { ctx, per } = raw[id(r)];
    const c = combineModels(Object.entries<any>(per).map(([m, d]) => scoreOneModel(m as WeatherModelId,
      v === 'cu' ? d : (v === 'N0' ? dropUnderground : terrainFollowing)(d, G[r.key][m], ctx.valleyElevation), ctx, r.date)));
    return { status: c.status, top: c.cloudTop, score: c.score, worth: isWorthGoing({ status: c.status, agreement: c.agreement, deltaH: c.cloudTop !== null ? ctx.observerAlt - c.cloudTop : null }) };
  };
  const res = rows.map(r => ({ r, cu: run(r, 'cu'), N0: run(r, 'N0'), N1: run(r, 'N1') }));
  type R = typeof res[number];
  const cm = (s: R[], v: V) => ({ dung: s.filter(x => x.r.truth && x[v].worth).length, sot: s.filter(x => x.r.truth && !x[v].worth).length, nham: s.filter(x => !x.r.truth && x[v].worth).length, dk: s.filter(x => !x.r.truth && !x[v].worth).length });
  const H = res.filter(x => human(x.r)), S = res.filter(x => satMain(x.r)), L = res.filter(x => !human(x.r) && !satMain(x.r));
  for (const [label, s] of [['người đi', H.filter(x => x.r.src === 'người đi')], ['facebook', H.filter(x => x.r.src === 'facebook')], ['người đi + FB', H], ['vệ tinh >= 2400 m', S], ['vệ tinh thấp (chẩn đoán)', L]] as [string, R[]][]) {
    console.log(`\n${label} (n ${s.length}, tỉ lệ CÓ ${pct(s.filter(x => x.r.truth).length, s.length)})`);
    for (const v of VARIANTS) { const c = cm(s, v); console.log(`  ${v.padEnd(3)} trúng ${c.dung} sót ${c.sot} báo nhầm ${c.nham} đúng-không ${c.dk}`); }
  }
  for (const v of ['N0', 'N1'] as const) {
    const a = cm(H, 'cu'), b = cm(H, v), sa = cm(S, 'cu'), sb = cm(S, v);
    const gain = H.filter(x => x.r.truth && x[v].worth && !x.cu.worth && !snapWorth(x.r.snap) && x.r.date !== INSPIRED_DATE);
    const main = [...H, ...S];
    const up = main.filter(x => x[v].worth && !x.cu.worth && x.r.date !== INSPIRED_DATE), ok = up.filter(x => x.r.truth).length;
    const pool = main.filter(x => !x.cu.worth && x.r.date !== INSPIRED_DATE), base = pool.filter(x => x.r.truth).length / pool.length;
    // Đối chứng: chọn ngẫu nhiên cùng số dòng trong nhóm luật cũ không khuyên đi, bao nhiêu lần đúng bằng hoặc hơn luật thử.
    let seed = 1, hit = 0; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, N = 5000;
    for (let t = 0; t < N && up.length; t++) {
      const p = [...pool]; let k = 0;
      for (let i = 0; i < up.length; i++) { const j = i + Math.floor(rnd() * (p.length - i)); [p[i], p[j]] = [p[j], p[i]]; if (p[i].r.truth) k++; }
      if (k >= ok) hit++;
    }
    const T: [string, boolean, string][] = [
      ['T1 sót người đi + FB không tăng', b.sot <= a.sot, `${a.sot} -> ${b.sot}, mất ${H.filter(x => x.r.truth && x.cu.worth && !x[v].worth).length} ca đang trúng`],
      ['T2 bắt thêm >= 3 ca bản chụp thật sự sót, >= 3 ngày, trừ 24/12', gain.length >= 3 && new Set(gain.map(x => x.r.date)).size >= 3, `${gain.length} ca, ${new Set(gain.map(x => x.r.date)).size} ngày`],
      ['T3 báo nhầm người đi + FB tăng <= 1', b.nham - a.nham <= 1, `${a.nham} -> ${b.nham}`],
      ['T4 báo nhầm vệ tinh >= 2400 m tăng <= 10%', sb.nham <= sa.nham * 1.1, `${sa.nham} -> ${sb.nham}`],
      ['T5 ca đổi sang khuyên đi thắng tỉ lệ nền, p < 0,05', up.length > 0 && ok / up.length > base && hit / N < 0.05, `đúng ${pct(ok, up.length)}, nền ${Math.round(base * 100)}%, p ${up.length ? (hit / N).toFixed(3) : '-'}`],
    ];
    console.log(`\n== Tiêu chí ${v} ==`);
    for (const [t, d, s] of T) console.log(`  ${d ? 'ĐẠT  ' : 'TRƯỢT'} ${t}: ${s}`);
    console.log(`  => ${T.every(t => t[1]) ? 'ĐỦ điều kiện gọi phản biện' : 'BÁC'}; luật có chạy: đổi mặt mây ${res.filter(x => x[v].top !== x.cu.top).length}/${res.length}, đổi trạng thái ${res.filter(x => x[v].status !== x.cu.status).length}`);
    console.log(`  Khau Phạ 24/12: ${res.filter(x => id(x.r) === '2026-12-24DEO_KHAU_PHA').map(x => `${x.cu.status} ${x.cu.top} -> ${x[v].status} ${x[v].top} khuyên đi ${x[v].worth}`)}`);
    console.log(`  mọi ca đổi khuyên đi (người đi, FB, vệ tinh >= 2400 m):`);
    for (const x of main) if (x.cu.worth !== x[v].worth) console.log(`    ${x.r.date} ${x.r.key} ${x.r.src} ${x.r.alt} m ${x.r.truth ? 'CÓ' : 'KHÔNG'} | ${x.cu.status} ${x.cu.top} -> ${x[v].status} ${x[v].top} | ${x.r.truth === x[v].worth ? 'tốt hơn' : 'xấu hơn'}${snapWorth(x.r.snap) ? ' (bản chụp đã khuyên đi)' : ''}`);
  }
}

async function main() {
  await fill();
  const rows = all.filter(r => Object.keys(raw[id(r)]?.per ?? {}).length);
  console.log(`dòng ${rows.length}: người đi + FB ${rows.filter(human).length}, vệ tinh >= ${SAT_MAIN_MIN_ALT} m ${rows.filter(satMain).length}, vệ tinh thấp ${rows.filter(r => !human(r) && !satMain(r)).length}`);
  const noG = rows.filter(r => !G[r.key]); if (noG.length) throw new Error(`thiếu độ cao ô lưới: ${[...new Set(noG.map(r => r.key))]}`);
  if (process.argv.includes('--soi')) soi(rows);
  if (process.argv.includes('--cham')) cham(rows);
}
main().catch(e => { console.error(e.message); process.exit(1); });
