/**
 * Vòng đêm của bản bóng học `learner-v1` (phiếu g43df). Luật: NHAT-KY-HIEU-CHINH.md mục 10/12/2026.
 * 0 gọi mạng, 0 LLM. Đọc nhãn + bản chụp, ghi: data/learner/predictions.jsonl (chỉ NỐI), curve.json, doichieu.md, state.json.
 *   npx vite-node scripts/learner-loop.ts [--obs data/observations] [--out data/learner] [--hom-nay YYYY-MM-DD]
 * Thoát 0 = đo xong; 1 = LỖI ĐO (không ghi kết luận). KHÔNG đổi điểm/trạng thái/đáng đi/thứ hạng.
 */
import { readFileSync, writeFileSync, appendFileSync, existsSync, readdirSync, mkdirSync } from 'fs';
import { fbUsable } from './fb-auto';
import { LEARNER_VER, features, fitBefore, predictRow, walkForward, evaluate, updateStreak, type Labeled, type Pred, type StreakState, type SnapSpot } from './learner-core';

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const OBS = arg('--obs', 'data/observations'), OUT = arg('--out', 'data/learner');
const vnToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const TODAY = arg('--hom-nay', vnToday());
const POS = new Set(['BELOW', 'AT_EYE']);

interface Snap { date: string; snapshotAt: string; spots: SnapSpot[] }
const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8'));
const beforeDawn = (s: Snap) => Date.parse(s.snapshotAt) < Date.parse(`${s.date}T04:00:00+07:00`);

/** Nhãn đúng luật calibrate: người đi thắng Facebook; âm tính ngoài rạng sáng không chấm. */
export function loadTruth(obs: string): Map<string, { truth: 'SEA' | 'NO_SEA'; src: 'người đi' | 'facebook' }> {
  const m = new Map<string, { truth: 'SEA' | 'NO_SEA'; src: 'người đi' | 'facebook' }>();
  const fb = readJson<any[]>(`${obs}/fb-auto-reports.json`);
  for (const r of fb) {
    if (!r.spotKey || !fbUsable(r)) continue;
    const pos = POS.has(r.seaLevel);
    if (r.timeOfDay && r.timeOfDay !== 'DAWN' && !(pos && r.timeOfDay !== 'NIGHT')) continue;
    if (r.timeOfDay === 'NIGHT') continue;
    m.set(`${r.date}|${r.spotKey}`, { truth: pos ? 'SEA' : 'NO_SEA', src: 'facebook' });
  }
  for (const r of readJson<any[]>(`${obs}/field-reports.json`)) {
    if (!r.spotKey) continue;
    const pos = POS.has(r.seaLevel);
    if (r.timeOfDay && r.timeOfDay !== 'DAWN' && !(pos && r.timeOfDay !== 'NIGHT')) continue;
    if (r.timeOfDay === 'NIGHT') continue;
    m.set(`${r.date}|${r.spotKey}`, { truth: pos ? 'SEA' : 'NO_SEA', src: 'người đi' });
  }
  return m;
}
export function loadSnaps(obs: string): Map<string, Snap> {
  const out = new Map<string, Snap>();
  for (const f of readdirSync(obs).filter(f => /^\d{4}-\d{2}-\d{2}-forecast\.json$/.test(f))) {
    const s = readJson<Snap>(`${obs}/${f}`);
    if (s.snapshotAt && s.spots && beforeDawn(s)) out.set(s.date, s);
  }
  return out;
}
export function buildLabeled(truth: ReturnType<typeof loadTruth>, snaps: Map<string, Snap>): Labeled[] {
  const rows: Labeled[] = [];
  for (const [k, t] of truth) {
    const [date, key] = k.split('|');
    const sp = snaps.get(date)?.spots.find(s => s.key === key);
    const x = sp && features(sp);
    if (x) rows.push({ date, key, truth: t.truth, src: t.src, x, worthGoing: sp!.worthGoing });
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}
const f2 = (v: number) => (Number.isFinite(v) ? v.toFixed(3) : 'n/a');

function main() {
  mkdirSync(OUT, { recursive: true });
  const truth = loadTruth(OBS), snaps = loadSnaps(OBS);
  const labeled = buildLabeled(truth, snaps);
  if (truth.size === 0 || snaps.size === 0 || labeled.length === 0) { console.error(`LỖI ĐO: nhãn ${truth.size}, bản chụp ${snaps.size}, ghép được ${labeled.length}`); process.exit(1); }
  const logPath = `${OUT}/predictions.jsonl`;
  const log: any[] = existsSync(logPath) ? readFileSync(logPath, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
  const have = new Set(log.map(r => `${r.ver}|${r.date}|${r.key}`));
  // 1) Đoán TƯƠNG LAI: bản chụp ngày mai (hoặc mới nhất > hôm nay) nếu có, học trên nhãn có ngày <= hôm nay. Chỉ NỐI.
  const fitAt = arg('--fit-at', new Date().toISOString());
  const fits = fitBefore(labeled, addDays(TODAY, 1));
  let added = 0;
  const future = [...snaps.keys()].filter(d => d > TODAY).sort();
  if (!future.length) console.log(`chưa có bản chụp ngày > ${TODAY}: chỉ cập nhật bảng`);
  for (const d of future) {
    if (Date.parse(fitAt) >= Date.parse(`${d}T04:00:00+07:00`)) continue;   // không còn là "trước" (fit trễ)
    for (const s of snaps.get(d)!.spots) {
      const x = features(s);
      if (!x || have.has(`${LEARNER_VER}|${d}|${s.key}`)) continue;
      const p = predictRow(fits, x);
      const rec = { date: d, key: s.key, ver: LEARNER_VER, ...p, worthGoing: s.worthGoing ?? null, fitAt, trainedThrough: fits.trainedThrough, nTrain: fits.nTrain };
      appendFileSync(logPath, JSON.stringify(rec) + '\n'); log.push(rec); added++;
    }
  }
  // 2) Chấm TƯƠNG LAI THẬT: dòng nhật ký đã có nhãn.
  const real: Pred[] = [];
  for (const r of log.filter(r => r.ver === LEARNER_VER)) {
    const t = truth.get(`${r.date}|${r.key}`);
    if (t && Date.parse(r.fitAt) < Date.parse(`${r.date}T04:00:00+07:00`)) real.push({ date: r.date, key: r.key, truth: t.truth, p: r.p, pEngine: r.pEngine, pBase: r.pBase, worthGoing: r.worthGoing ?? undefined });
  }
  const realEv = evaluate(real);
  // 3) Hồi tố (chỉ để xem đường học, KHÔNG làm căn cứ bật).
  const retro = walkForward(labeled);
  const retroM = evaluate(retro).m;
  const stPath = `${OUT}/state.json`;
  const prev: { streak: StreakState; history: any[] } = existsSync(stPath) ? readJson(stPath) : { streak: { start: null, last: null }, history: [] };
  const { state, propose } = updateStreak(prev.streak, TODAY, realEv.v);
  const history = prev.history.filter(h => h.date !== TODAY).concat([{ date: TODAY, n: realEv.m.n, ready: realEv.v.ready, allPass: realEv.v.allPass, brier: realEv.m.brier, brierEng: realEv.m.brierEng }]);
  writeFileSync(stPath, JSON.stringify({ ver: LEARNER_VER, streak: state, propose, history }, null, 1) + '\n');
  // đường học hồi tố theo ngày (Brier tích luỹ)
  const curve = [...new Set(retro.map(r => r.date))].sort().map(d => { const m = evaluate(retro.filter(r => r.date <= d)).m; return { date: d, n: m.n, brier: m.brier, brierEng: m.brierEng, brierBase: m.brierBase }; });
  writeFileSync(`${OUT}/curve.json`, JSON.stringify(curve) + '\n');
  const k = realEv.v.K;
  const md = [
    `# Bản bóng học ${LEARNER_VER} - ${TODAY}`, '',
    `Nhãn ${truth.size}, ghép với bản chụp trước rạng sáng ${labeled.length} dòng / ${new Set(labeled.map(r => r.date)).size} ngày. Hôm nay đoán thêm ${added} dòng cho ngày sau.`, '',
    `## Tương lai thật (căn cứ duy nhất): ${realEv.v.why}`, `Dòng có nhãn ${realEv.m.n}, ngày ${realEv.m.days}, KHÔNG ${realEv.m.neg}.`,
    ...(realEv.v.ready ? [`Brier p ${f2(realEv.m.brier)} | nền ${f2(realEv.m.brierBase)} | engine hiệu chuẩn ${f2(realEv.m.brierEng)}`,
      `Bắt được ${f2(realEv.m.recall)} (engine ${f2(realEv.m.engRecall)}), báo nhầm ${f2(realEv.m.fpr)}, Peirce ${f2(realEv.m.peirce)} (engine ${f2(realEv.m.engPeirce)}); bootstrap ${f2(realEv.v.bootShare ?? NaN)}`,
      `K1 ${k.K1} K2 ${k.K2} K3 ${k.K3} K4 ${k.K4} K5 ${k.K5} K6 ${k.K6}`, `Chuỗi đạt: ${state.start ?? 'không'} -> ${state.last ?? ''}. ${propose ? 'ĐỦ ĐIỀU KIỆN ĐỀ XUẤT (cần Luật cổng + anh duyệt, không tự bật).' : 'Chưa đề xuất.'}`] : []),
    '', `## Hồi tố (chỉ xem đường học, không làm căn cứ bật)`,
    `n ${retroM.n}: Brier p ${f2(retroM.brier)} | nền ${f2(retroM.brierBase)} | engine hiệu chuẩn ${f2(retroM.brierEng)}; bắt được ${f2(retroM.recall)}, báo nhầm ${f2(retroM.fpr)}.`, '',
  ].join('\n');
  writeFileSync(`${OUT}/doichieu.md`, md);
  console.log(md);
}
if (!process.env.VITEST) main();
