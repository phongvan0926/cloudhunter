/** g0896: xuất bản chụp + nhãn (luật calibrate) cho cham.py. npx vite-node scripts/g0896/xuat.ts <ngày đầu> <ngày cuối>. Không in, không tính luật U. */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { MOUNTAIN_DB } from '../../constants/mountains';
import { isWorthGoing } from '../../services/cloudScoreEngine';
import { TOP_VOTE_MODELS } from '../../services/worthRule';
import { fbUsable } from '../fb-auto';
import { dawnRank, snapshotBeforeDawn } from '../truth-rules';
const DIR = 'data/observations', [A, B] = process.argv.slice(2), OUT = `${homedir()}/.cache/ch-g0896/out`, rd = (f: string) => JSON.parse(readFileSync(f, 'utf-8')), ok = (d: string) => d >= A && d <= B;
if (!A || !B) throw new Error('thiếu ngày đầu, ngày cuối');
const fc: any[] = [], lab = new Map<string, any>(), sea = (r: any) => r.seaLevel === 'BELOW' || r.seaLevel === 'AT_EYE';
for (const f of readdirSync(DIR).filter(f => f.endsWith('-forecast.json')).sort()) {
  const j = rd(`${DIR}/${f}`); if (!ok(j.date) || !snapshotBeforeDawn(j.date, j.snapshotAt)) continue;
  for (const s of j.spots) { if (s.error || !s.perModel) continue;
    const old = isWorthGoing({ status: s.status, agreement: s.agreement, deltaH: s.deltaH }), st = s.worthGoingBase ?? s.worthGoing;
    if (st !== undefined && st !== old) throw new Error(`luật cũ lệch ${j.date} ${s.key}`);
    fc.push({ date: j.date, key: s.key, obs: s.observerAlt, status: s.status, dH: s.deltaH ?? null, old, tops: TOP_VOTE_MODELS.map(m => s.perModel.find((x: any) => x.model === m)?.cloudTop ?? null) }); }
}
for (const r of rd(`${DIR}/fb-auto-reports.json`)) { if (!fbUsable(r) || (r.timeOfDay && r.timeOfDay !== 'DAWN')) continue; lab.set(`${r.date}|${r.spotKey}`, { date: r.date, key: r.spotKey, y: sea(r), src: 'facebook', rank: -1 }); }
for (const r of rd(`${DIR}/field-reports.json`)) { const k = r.spotKey; if (!k || !MOUNTAIN_DB[k]) continue;
  if (r.timeOfDay && r.timeOfDay !== 'DAWN' && !(sea(r) && r.timeOfDay !== 'NIGHT')) continue;
  const rank = dawnRank(r.timeOfDay), p = lab.get(`${r.date}|${k}`); if (!p || rank >= p.rank) lab.set(`${r.date}|${k}`, { date: r.date, key: k, y: sea(r), src: 'người đi', rank }); }
const L = [...lab.values()].filter(l => ok(l.date));
mkdirSync(OUT, { recursive: true }); writeFileSync(`${OUT}/nen.json`, JSON.stringify({ fc, labels: L })); console.log(fc.length, 'điểm-ngày', new Set(fc.map(f => f.date)).size, 'ngày;', L.length, 'nhãn');
