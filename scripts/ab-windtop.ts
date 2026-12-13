/**
 * ab-windtop.ts - chấm H-ĐC "gió đỉnh cao đo ở lớp mây" (đăng ký trước 13/12/2026, phiếu gb1c8, NHAT-KY-HIEU-CHINH.md).
 * Chỉ điểm >= 2200 m (điểm khác không đổi). Lấy khối thung lũng và khối chỗ đứng riêng như app, lưu đệm để chạy lại
 * không xin thêm. Không thêm biến thể sau khi xem kết quả.
 *
 *   npx --no-install vite-node scripts/ab-windtop.ts <file-đệm.json>
 *   Chấm ngoài mẫu ngày 15/02/2027: thêm TU=2026-12-14 đằng trước.
 */
if (typeof (globalThis as any).localStorage === 'undefined') {
  const mem = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
}
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'fs';
import { MOUNTAIN_DB } from '../constants/mountains';
import { addDaysStr, aggregateDayModel, makeHourlyBlock, HOURLY_VARS, OBSERVER_VARS, WeatherModelId } from '../services/weatherService';
import { valleyElevationsForAll } from '../services/rankingService';
import { scoreOneModel, combineModels, isWorthGoing, HIGH_PEAK_WIND_ALT } from '../services/cloudScoreEngine';
import { fbUsable } from './fb-auto';
import { satelliteTruth, SAT_MAIN_MIN_ALT, dawnRank } from './truth-rules';

const DIR = 'data/observations';
const CACHE = process.argv[process.argv.length - 1];
if (!CACHE.endsWith('.json')) throw new Error('Thiếu đường dẫn file đệm');
const MODELS: WeatherModelId[] = ['gfs_seamless', 'icon_seamless', 'ukmo_seamless'];
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const load = (f: string) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf-8'));
const high = (k: string) => !!MOUNTAIN_DB[k] && MOUNTAIN_DB[k].elevation >= HIGH_PEAK_WIND_ALT;

interface Row { date: string; key: string; truth: boolean; src: 'người đi' | 'facebook' | 'vệ tinh' }
const rows = new Map<string, Row>();
const snaps = new Set(readdirSync(DIR).filter(f => f.endsWith('-forecast.json')).map(f => f.slice(0, 10)));
for (const f of readdirSync(DIR).filter(f => f.endsWith('-satellite.json')))
  for (const o of load(f)) {
    if (!high(o.key) || !snaps.has(o.date) || o.verdict === 'NO_DATA') continue;
    const alt = o.observerAlt ?? MOUNTAIN_DB[o.key].elevation;
    const t = satelliteTruth({ ...o, observerAlt: alt });
    if (t && alt >= SAT_MAIN_MIN_ALT) rows.set(o.date + o.key, { date: o.date, key: o.key, truth: t === 'SEA', src: 'vệ tinh' });
  }
const human = (list: any[], src: Row['src']) => {
  for (const r of [...list].sort((a, b) => dawnRank(a.timeOfDay) - dawnRank(b.timeOfDay))) {
    if (!r.spotKey || dawnRank(r.timeOfDay) === 0 || !high(r.spotKey) || !snaps.has(r.date)) continue;
    rows.set(r.date + r.spotKey, { date: r.date, key: r.spotKey, truth: r.seaLevel === 'BELOW' || r.seaLevel === 'AT_EYE', src });
  }
};
human(load('fb-auto-reports.json').filter(fbUsable), 'facebook');
human(load('field-reports.json'), 'người đi');

async function get(url: string): Promise<any[]> {
  for (let a = 0; a < 3; a++) {
    const res = await fetch(url);
    if (res.ok) { const d = await res.json(); return Array.isArray(d) ? d : [d]; }
    const txt = await res.text();
    console.error(`HTTP ${res.status} ${txt.slice(0, 120)}`);
    if (/Daily|Hourly/i.test(txt)) break;
    await sleep(65000);
  }
  throw new Error('không lấy được dữ liệu, dừng (không chấm trên mẻ hụt)');
}

async function main() {
  const raw: Record<string, any> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf-8')) : {};
  const valleys = await valleyElevationsForAll();
  const todo = [...rows.values()].filter(r => !raw[r.date + r.key]);
  const keys = [...new Set(todo.map(r => r.key))];
  if (keys.length) {
    const dates = todo.map(r => r.date).sort();
    const spots = keys.map(k => MOUNTAIN_DB[k]);
    const url = (elev: number[], vars: readonly string[]) => `https://historical-forecast-api.open-meteo.com/v1/forecast`
      + `?latitude=${spots.map(m => m.lat.toFixed(4)).join(',')}&longitude=${spots.map(m => m.lon.toFixed(4)).join(',')}`
      + `&elevation=${elev.join(',')}&hourly=${vars.join(',')}&models=${MODELS.join(',')}`
      + `&start_date=${addDaysStr(dates[0], -1)}&end_date=${dates[dates.length - 1]}&timezone=Asia%2FBangkok`;
    const v = await get(url(keys.map(k => Math.round(valleys[k])), HOURLY_VARS));
    await sleep(65000);
    const o = await get(url(spots.map(m => m.elevation), OBSERVER_VARS));
    keys.forEach((key, i) => {
      const vb = makeHourlyBlock(v[i].hourly), ob = makeHourlyBlock(o[i].hourly), mt = MOUNTAIN_DB[key];
      for (const r of todo.filter(r => r.key === key)) {
        const per: Record<string, any> = {};
        for (const m of MODELS) { const d = aggregateDayModel(vb, ob, m, r.date, addDaysStr(r.date, -1)); if (d) per[m] = d; }
        if (Object.keys(per).length) raw[r.date + key] = { ctx: { valleyElevation: Math.round(valleys[key]), observerAlt: mt.elevation, zone: mt.zone, lat: mt.lat }, per };
      }
    });
    writeFileSync(CACHE, JSON.stringify(raw));
  }
  const run = (r: Row, on: boolean) => {
    const e = raw[r.date + r.key];
    const c = combineModels(Object.entries(e.per).map(([m, d]: any) => scoreOneModel(m, d, e.ctx, r.date, { windAtCloudTop: on })));
    const dH = c.cloudTop !== null ? e.ctx.observerAlt - c.cloudTop : null;
    return { score: c.score, status: c.status, top: c.cloudTop, worth: isWorthGoing({ status: c.status, agreement: c.agreement, deltaH: dH }) };
  };
  const have = [...rows.values()].filter(r => raw[r.date + r.key] && r.date >= (process.env.TU ?? '')).sort((a, b) => (a.date + a.key).localeCompare(b.date + b.key));
  const res = have.map(r => ({ r, a: run(r, false), b: run(r, true) }));
  console.log(`hàng có sự thật ${rows.size}, có dữ liệu ${have.length}`);
  const cm = (s: typeof res, v: 'a' | 'b') => ({ dung: s.filter(x => x.r.truth && x[v].worth).length, sot: s.filter(x => x.r.truth && !x[v].worth).length, nham: s.filter(x => !x.r.truth && x[v].worth).length, dungKhong: s.filter(x => !x.r.truth && !x[v].worth).length });
  const bacc = (s: typeof res, v: 'a' | 'b') => { const c = cm(s, v); return (c.dung / (c.dung + c.sot) + c.dungKhong / (c.dungKhong + c.nham)) / 2; };
  for (const [label, s] of [['người đi', res.filter(x => x.r.src === 'người đi')], ['facebook', res.filter(x => x.r.src === 'facebook')], ['người+FB', res.filter(x => x.r.src !== 'vệ tinh')], ['vệ tinh', res.filter(x => x.r.src === 'vệ tinh')]] as const)
    console.log(label.padEnd(10), 'n', s.length, 'cũ', JSON.stringify(cm(s, 'a')), 'H-ĐC', JSON.stringify(cm(s, 'b')), 'bacc', bacc(s, 'a').toFixed(3), '->', bacc(s, 'b').toFixed(3));
  console.log('\n== ca đổi đáng đi ==');
  for (const { r, a, b } of res) if (a.worth !== b.worth)
    console.log(`${r.date} ${r.key.padEnd(16)} ${r.src.padEnd(8)} ${r.truth ? 'CÓ   ' : 'KHÔNG'} | ${a.score} ${a.status} -> ${b.score} ${b.status} top ${b.top}`);
}
main().catch(e => { console.error(e.message); process.exit(1); });
