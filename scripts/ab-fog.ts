/**
 * ab-fog.ts - chấm đợt FOG (đăng ký trước 24/12/2026, phiếu g6fce, NHAT-KY-HIEU-CHINH.md): Ha (nắp ở chân nghịch nhiệt)
 * và Hb (đọc mây quanh người bằng nội suy đúng cao độ đứng) so với engine-2.8.3, cùng một mẻ dữ liệu, một lần.
 * Không thêm biến thể sau khi xem kết quả. Dữ liệu lưu đệm nên chạy lại không xin thêm; còn thiếu dòng thì KHÔNG chấm.
 *   npx --no-install vite-node scripts/ab-fog.ts <file-đệm.json> [--uoc]     (--uoc: chỉ in chi phí, không gọi mạng)
 */
if (typeof (globalThis as any).localStorage === 'undefined') {
  const mem = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
}
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { MOUNTAIN_DB } from '../constants/mountains';
import { addDaysStr, aggregateDayModel, makeHourlyBlock, HOURLY_VARS, OBSERVER_VARS, WeatherModelId } from '../services/weatherService';
import { valleyElevationsForAll } from '../services/rankingService';
import { scoreOneModel, combineModels, isWorthGoing } from '../services/cloudScoreEngine';
import { SAT_MAIN_MIN_ALT } from './truth-rules';
import { fogRows, FogRow } from './fog-rows';

const CACHE = process.argv.slice(2).find(a => a.endsWith('.json'));
if (!CACHE) throw new Error('Thiếu đường dẫn file đệm');
const UNTIL = '2026-12-23', DAYS = 13;
const MODELS: WeatherModelId[] = ['gfs_seamless', 'icon_seamless', 'ukmo_seamless'];
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const id = (r: { date: string; key: string }) => r.date + r.key;

const VARIANTS = {
  cu: {},
  Ha: { cloudTop: { capAtBase: true } },
  Hb: { observerInterp: true },
  'Ha+Hb': { cloudTop: { capAtBase: true }, observerInterp: true },   // chỉ mô tả, không xét nhận
} as const;
type V = keyof typeof VARIANTS;
/** Ca đã dùng để nghĩ ra từng giả thuyết: không tính là lợi ích. */
const INSPIRED: Record<string, string[]> = {
  Ha: ['2026-11-27TA_XUA_SON_LA', '2026-11-26FANSIPAN', '2026-11-26NGU_CHI_SON'],
  Hb: ['2026-11-19TA_XUA_SON_LA', '2026-12-02TA_XUA_SON_LA', '2026-12-16NGAI_THAU_THUONG', '2026-12-17NGAI_THAU_THUONG'],
};

async function get(url: string): Promise<any[]> {
  for (let a = 0; a < 5; a++) {
    let txt = '';
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(90000) });
      txt = await res.text();
      if (res.ok) { const d = JSON.parse(txt); return Array.isArray(d) ? d : [d]; }
      txt = `HTTP ${res.status} ${txt}`;
    } catch (e: any) { txt = e.message; }
    console.error(`  ${txt.slice(0, 140)}`);
    if (/Daily/i.test(txt)) break;
    await sleep(/Hourly/i.test(txt) ? 15 * 60000 : 65000);
  }
  throw new Error('không lấy được dữ liệu, dừng (chạy lại để lấy tiếp; không chấm trên mẻ hụt)');
}

async function main() {
  const all = fogRows(UNTIL).rows;
  const main_ = all.filter(r => r.src !== 'vệ tinh' || r.alt >= SAT_MAIN_MIN_ALT);
  const raw: Record<string, any> = existsSync(CACHE!) ? JSON.parse(readFileSync(CACHE!, 'utf-8')) : {};
  const dates = main_.map(r => r.date).sort();
  let cost = 0;
  const jobs: { from: string; to: string; keys: string[] }[] = [];
  for (let d = dates[0]; d <= dates[dates.length - 1]; d = addDaysStr(d, DAYS)) {
    const to = addDaysStr(d, DAYS - 1) > UNTIL ? UNTIL : addDaysStr(d, DAYS - 1);
    const keys = [...new Set(main_.filter(r => r.date >= d && r.date <= to && !(id(r) in raw)).map(r => r.key))];
    for (let i = 0; i < keys.length; i += 30) jobs.push({ from: d, to, keys: keys.slice(i, i + 30) });
  }
  const w = (n: number) => n * (HOURLY_VARS.length * 3 / 10 + OBSERVER_VARS.length * 3 / 10);
  cost = jobs.reduce((a, j) => a + w(j.keys.length), 0);
  console.log(`dòng chính ${main_.length} (người đi ${main_.filter(r => r.src === 'người đi').length}, FB ${main_.filter(r => r.src === 'facebook').length}, vệ tinh >= ${SAT_MAIN_MIN_ALT} m ${main_.filter(r => r.src === 'vệ tinh').length}); ${jobs.length} lô, ~${Math.round(cost)} lượt quy đổi`);
  if (process.argv.includes('--uoc')) return;
  if (jobs.length) {
    const valleys = await valleyElevationsForAll();
    for (const [n, j] of jobs.entries()) {
      const spots = j.keys.map(k => MOUNTAIN_DB[k]);
      const url = (elev: number[], vars: readonly string[]) => `https://historical-forecast-api.open-meteo.com/v1/forecast`
        + `?latitude=${spots.map(m => m.lat.toFixed(4)).join(',')}&longitude=${spots.map(m => m.lon.toFixed(4)).join(',')}`
        + `&elevation=${elev.join(',')}&hourly=${vars.join(',')}&models=${MODELS.join(',')}`
        + `&start_date=${addDaysStr(j.from, -1)}&end_date=${j.to}&timezone=Asia%2FBangkok`;
      const v = await get(url(j.keys.map(k => Math.round(valleys[k])), HOURLY_VARS));
      const o = await get(url(spots.map(m => m.elevation), OBSERVER_VARS));
      if (v.length !== spots.length || o.length !== spots.length || !v[0]?.hourly) throw new Error('phản hồi thiếu vị trí');
      j.keys.forEach((key, i) => {
        const vb = makeHourlyBlock(v[i].hourly), ob = makeHourlyBlock(o[i].hourly), mt = MOUNTAIN_DB[key];
        for (const r of all.filter(r => r.key === key && r.date >= j.from && r.date <= j.to)) {
          const per: Record<string, any> = {};
          for (const m of MODELS) { const d = aggregateDayModel(vb, ob, m, r.date, addDaysStr(r.date, -1)); if (d) per[m] = d; }
          raw[id(r)] = { ctx: { valleyElevation: Math.round(valleys[key]), observerAlt: mt.elevation, zone: mt.zone, lat: mt.lat }, per };
        }
      });
      writeFileSync(CACHE!, JSON.stringify(raw));
      console.log(`  lô ${n + 1}/${jobs.length} ${j.from}..${j.to} ${j.keys.length} điểm`);
      if (n + 1 < jobs.length) await sleep(Math.max(20000, w(j.keys.length) / 500 * 60000));
    }
  }

  const run = (r: FogRow, v: V) => {
    const e = raw[id(r)];
    const c = combineModels(Object.entries(e.per).map(([m, d]: any) => scoreOneModel(m, d, e.ctx, r.date, VARIANTS[v] as any)));
    const dH = c.cloudTop !== null ? e.ctx.observerAlt - c.cloudTop : null;
    return { score: c.score, status: c.status, top: c.cloudTop, worth: isWorthGoing({ status: c.status, agreement: c.agreement, deltaH: dH }) };
  };
  const have = all.filter(r => raw[id(r)] && Object.keys(raw[id(r)].per).length);
  const res = have.map(r => ({ r, cu: run(r, 'cu'), Ha: run(r, 'Ha'), Hb: run(r, 'Hb'), 'Ha+Hb': run(r, 'Ha+Hb') }));
  type R = typeof res[number];
  const human = (x: R) => x.r.src !== 'vệ tinh', satMain = (x: R) => !human(x) && x.r.alt >= SAT_MAIN_MIN_ALT;
  console.log(`dòng chính có dữ liệu ${have.filter(r => r.src !== 'vệ tinh' || r.alt >= SAT_MAIN_MIN_ALT).length}/${main_.length}`);
  console.log(`tính lại luật cũ trùng trạng thái bản chụp (người đi + FB): ${res.filter(x => human(x) && x.cu.status === x.r.snap.status).length}/${res.filter(human).length}`);
  const cm = (s: R[], v: V) => ({ dung: s.filter(x => x.r.truth && x[v].worth).length, sot: s.filter(x => x.r.truth && !x[v].worth).length, nham: s.filter(x => !x.r.truth && x[v].worth).length, dungKhong: s.filter(x => !x.r.truth && !x[v].worth).length });
  const groups: [string, (x: R) => boolean][] = [['người đi', x => x.r.src === 'người đi'], ['facebook', x => x.r.src === 'facebook'], ['người đi + FB', human],
    ['vệ tinh >= 2400 m', satMain], ['vệ tinh thấp (chẩn đoán)', x => !human(x) && !satMain(x)]];
  for (const [label, sel] of groups) {
    const s = res.filter(sel);
    console.log(`\n${label} (n ${s.length})`);
    for (const v of Object.keys(VARIANTS) as V[]) { const c = cm(s, v); console.log(`  ${v.padEnd(6)} đúng ${c.dung} bỏ sót ${c.sot} báo nhầm ${c.nham} đúng-không ${c.dungKhong}`); }
  }
  for (const v of ['Ha', 'Hb'] as const) {
    const h = res.filter(human), sm = res.filter(satMain), a = cm(h, 'cu'), b = cm(h, v), sa = cm(sm, 'cu'), sb = cm(sm, v);
    const gain = h.filter(x => x.r.truth && x[v].worth && !x.cu.worth), lost = h.filter(x => x.r.truth && !x[v].worth && x.cu.worth);
    const clean = gain.filter(x => !INSPIRED[v].includes(id(x.r)));
    const up = [...h, ...sm].filter(x => x[v].worth && !x.cu.worth && !INSPIRED[v].includes(id(x.r)));
    const ok = up.filter(x => x.r.truth).length;
    const T: [string, boolean, string][] = [
      ['T1 bỏ sót người đi + FB không tăng', b.sot <= a.sot, `${a.sot} -> ${b.sot}, mất ${lost.length}`],
      ['T2 bắt thêm >= 3 ca người đi/FB trên >= 3 ngày (trừ ca nghĩ ra)', clean.length >= 3 && new Set(clean.map(x => x.r.date)).size >= 3, `${clean.length} ca, ${new Set(clean.map(x => x.r.date)).size} ngày; ca nghĩ ra cứu được ${gain.length - clean.length}`],
      ['T3 báo nhầm người đi + FB tăng <= 1', b.nham - a.nham <= 1, `${a.nham} -> ${b.nham}`],
      ['T4 báo nhầm vệ tinh >= 2400 m tăng <= 10%', sb.nham <= sa.nham * 1.1, `${sa.nham} -> ${sb.nham}`],
      ['T5 ca đổi sang khuyên đi đúng >= 50%', up.length > 0 && ok / up.length >= 0.5, `${ok}/${up.length}`],
    ];
    console.log(`\n== Tiêu chí ${v} ==`);
    for (const [t, d, s] of T) console.log(`  ${d ? 'ĐẠT  ' : 'TRƯỢT'} ${t}: ${s}`);
    console.log(`  => ${T.every(t => t[1]) ? 'ĐỦ điều kiện gọi phản biện' : 'BÁC'}`);
    const topMoved = res.filter(x => x[v].top !== x.cu.top).length, stMoved = res.filter(x => x[v].status !== x.cu.status).length;
    console.log(`  luật có chạy: đổi mặt mây ${topMoved}/${res.length} dòng, đổi trạng thái ${stMoved}`);
  }
  for (const v of ['Ha', 'Hb', 'Ha+Hb'] as const) {
    console.log(`\n== Mọi ca đổi đáng đi: ${v} ==`);
    for (const x of res) if (x.cu.worth !== x[v].worth)
      console.log(`  ${x.r.date} ${x.r.key.padEnd(18)} ${x.r.src.padEnd(8)} ${x.r.alt} m ${x.r.truth ? 'CÓ   ' : 'KHÔNG'} | ${x.cu.status} ${x.cu.top ?? '-'} -> ${x[v].status} ${x[v].top ?? '-'} | ${x.r.truth === x[v].worth ? 'tốt hơn' : 'xấu hơn'}${INSPIRED[v]?.includes(id(x.r)) ? ' (ca nghĩ ra)' : ''}`);
  }
  console.log('\n== 32 ca FOG bỏ sót của bản chụp, tính lại trên mẻ này ==');
  for (const x of res) if (human(x) && x.r.truth && x.r.snap.status === 'FOG' && !x.r.snap.worthGoing)
    console.log(`  ${x.r.date} ${x.r.key.padEnd(18)} chụp ${x.r.snap.cloudTop ?? '-'} | ` + (Object.keys(VARIANTS) as V[]).map(v => `${v} ${x[v].status} ${x[v].top ?? '-'}${x[v].worth ? ' ĐI' : ''}`).join(' | '));
}
main().catch(e => { console.error(e.message); process.exit(1); });
