/**
 * wide-card-count.ts - thẻ "diện rộng" (luật H) bật ở bao nhiêu buổi app bỏ sót, và bật nhầm bao nhiêu (g0f3a, 24/12/2026).
 * CHỈ ĐẾM. Ngưỡng T1-T4 đăng ký trước ở docs/the-dien-rong-va-buoi-bo-sot.md, không chỉnh theo kết quả.
 *   npx --no-install vite-node scripts/wide-card-count.ts [ngày-cuối]          0 gọi mạng, đọc data/wide-card-rebuilt.json
 *   npx --no-install vite-node scripts/wide-card-count.ts --tai [ngày-cuối]    tải phần còn thiếu (Single Runs, 00Z ngày D-1)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { WIDE_SEA_CELLS, wideSeaDay, WideSeaDay } from '../services/wideSea';
import { countCallsAs } from './count-calls';
import { fogRows, load, snapWorth, FogRow } from './fog-rows';
import { snapshotBeforeDawn } from './truth-rules';

const OUT = 'data/wide-card-rebuilt.json';
const FROM = '2026-08-22', SPLIT = '2026-10-20', OOS = '2026-12-06';
const args = process.argv.slice(2);
const until = args.find(a => /^\d{4}-\d\d-\d\d$/.test(a)) ?? '2026-12-23';
const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const calendar: string[] = [];
for (let d = FROM; d <= until; d = shift(d, 1)) calendar.push(d);

type Rebuilt = WideSeaDay & { run?: string; error?: string };
const file: { source: string; days: Record<string, Rebuilt> } = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf-8'))
  : { source: 'DỰNG LẠI: Open-Meteo Single Runs, ecmwf_ifs025, lần chạy 00Z ngày D-1, qua wideSeaDay()', days: {} };

if (args.includes('--tai')) {
  countCallsAs('wide-card-count');
  for (const d of calendar) {
    if (file.days[d] && !file.days[d].error) continue;
    const run = `${shift(d, -1)}T00:00`;
    const url = 'https://single-runs-api.open-meteo.com/v1/forecast'
      + `?latitude=${WIDE_SEA_CELLS.map(c => c.lat).join(',')}&longitude=${WIDE_SEA_CELLS.map(c => c.lon).join(',')}`
      + `&hourly=cloud_cover_low,relative_humidity_700hPa&models=ecmwf_ifs025&timezone=Asia%2FHo_Chi_Minh&forecast_days=2&run=${run}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(40_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`);
      const j = await res.json();
      if (!Array.isArray(j) || j.length !== 4) throw new Error('không đủ 4 ô');
      file.days[d] = { ...wideSeaDay(d, j.map((x: any) => x.hourly)), run };
    } catch (e: any) {
      file.days[d] = { date: d, state: 'NO_DATA', low: null, rh700: null, run, error: String(e?.message || e) };
    }
    writeFileSync(OUT, JSON.stringify(file, null, 1) + '\n');
    await new Promise(r => setTimeout(r, 1500));
  }
}

// --- trạng thái thẻ theo ngày ---
const real: Record<string, WideSeaDay> = {};
for (const f of readdirSync('data/observations').filter(f => f.endsWith('-forecast.json'))) {
  const j = load(f), w = j.wideSea?.days?.find((x: WideSeaDay) => x.date === j.date);
  if (w && w.state !== 'NO_DATA' && snapshotBeforeDawn(j.date, j.snapshotAt)) real[j.date] = w;
}
type Card = 'ON' | 'OFF' | '?';
const reb = (d: string): Card => { const s = file.days[d]?.state; return s === 'ON' || s === 'OFF' ? s : '?'; };
const card = (d: string): Card => (real[d] ? (real[d].state as Card) : reb(d));

const both = calendar.filter(d => real[d] && reb(d) !== '?');
const same = both.filter(d => reb(d) === real[d].state);
console.log(`Tới ${until}. Trạng thái thẻ: bản chụp thật ${calendar.filter(d => real[d]).length} ngày, dựng lại ${calendar.filter(d => !real[d] && reb(d) !== '?').length}, không biết ${calendar.filter(d => card(d) === '?').length} (tổng ${calendar.length})`);
console.log(`Kiểm phép dựng lại trên ngày có bản chụp thật: khớp ${same.length}/${both.length}; lệch: ${both.filter(d => !same.includes(d)).map(d => `${d} thật ${real[d].state} dựng ${reb(d)}`).join('; ') || 'không'}`);

// --- đếm ---
const wilson = (x: number, n: number) => {
  const z = 1.96, p = x / n, c = 1 + z * z / n, m = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [(m - s) / c, (m + s) / c];
};
const pc = (x: number) => `${Math.round(x * 100)}%`;
interface T { on: number; n: number; unk: number }
const tally = (ds: string[]): T => {
  const c = ds.map(card);
  return { on: c.filter(x => x === 'ON').length, n: c.filter(x => x !== '?').length, unk: c.filter(x => x === '?').length };
};
const show = (t: T) => (t.n ? `${t.on}/${t.n} = ${pc(t.on / t.n)} [${wilson(t.on, t.n).map(pc).join('-')}]` : '0/0') + `, không biết ${t.unk}`;
const human = fogRows(until).rows.filter(r => r.src !== 'vệ tinh');
const days = (rs: FogRow[]) => [...new Set(rs.map(r => r.date))].sort();

function block(title: string, inWin: (d: string) => boolean) {
  const rs = human.filter(r => inWin(r.date)), sea = rs.filter(r => r.truth), no = rs.filter(r => !r.truth);
  const miss = sea.filter(r => !snapWorth(r.snap)), hit = sea.filter(r => snapWorth(r.snap));
  const seaDays = days(sea), noDays = days(no).filter(d => !seaDays.includes(d));
  const cal = tally(calendar.filter(inWin));
  const r = { miss: tally(miss.map(x => x.date)), missD: tally(days(miss)), hit: tally(hit.map(x => x.date)), hitD: tally(days(hit)), seaD: tally(seaDays), no: tally(no.map(x => x.date)), noD: tally(noDays), cal };
  console.log(`\n== ${title} ==`);
  console.log(`  thẻ bật / buổi app BỎ SÓT:        ${show(r.miss)}`);
  console.log(`  thẻ bật / NGÀY có buổi bỏ sót:    ${show(r.missD)}`);
  console.log(`  thẻ bật / buổi app BÁO TRÚNG:     ${show(r.hit)}`);
  console.log(`  thẻ bật / NGÀY có buổi báo trúng: ${show(r.hitD)}`);
  console.log(`  thẻ bật / NGÀY có người báo CÓ:   ${show(r.seaD)}`);
  console.log(`  thẻ bật / buổi báo KHÔNG có mây:  ${show(r.no)}`);
  console.log(`  thẻ bật / NGÀY chỉ có báo KHÔNG:  ${show(r.noD)}`);
  console.log(`  thẻ bật / mọi ngày lịch:          ${show(r.cal)}`);
  const keysOf = (d: string) => [...new Set(no.filter(x => x.date === d).map(x => x.key))].join('+');
  console.log(`  từng ngày KHÔNG: ${noDays.map(d => `${d} ${card(d)} ${keysOf(d)}`).join('; ') || 'không có'}`);
  return { ...r, noKeys: noDays.filter(d => card(d) !== '?').map(keysOf) };
}
block('CẢ KHO', () => true);
block(`TỚI ${SPLIT}`, d => d <= SPLIT);
const w = block(`SAU ${SPLIT} (cửa sổ quyết định)`, d => d > SPLIT);
block(`TỪ ${OOS} (ngoài mẫu của luật H)`, d => d >= OOS);
block(`SAU ${SPLIT}, chỉ ngày có BẢN CHỤP THẬT`, d => d > SPLIT && !!real[d]);

// --- soi từng ngày (mô tả, không tham gia phán) ---
const val = (d: string) => real[d] ?? file.days[d];
console.log('\nCác ngày thẻ BẬT:');
for (const d of calendar.filter(d => card(d) === 'ON')) {
  const a = human.filter(x => x.date === d), sea = a.filter(x => x.truth);
  console.log(`  ${d} ${real[d] ? 'bản chụp thật' : 'dựng lại'} mây thấp ${val(d).low} RH700 ${val(d).rh700} | bỏ sót ${sea.filter(x => !snapWorth(x.snap)).length}, trúng ${sea.filter(x => snapWorth(x.snap)).length}, báo KHÔNG: ${a.filter(x => !x.truth).map(x => x.key).join(', ') || '-'}`);
}
const offMiss = days(human.filter(r => r.date > SPLIT && r.truth && !snapWorth(r.snap))).filter(d => card(d) === 'OFF');
const lowBad = offMiss.filter(d => val(d).low! < 45), rhBad = offMiss.filter(d => val(d).rh700! >= 50);
console.log(`Sau ${SPLIT}, ngày có buổi bỏ sót mà thẻ TẮT: ${offMiss.length} (chỉ vì mây thấp < 45%: ${lowBad.filter(d => !rhBad.includes(d)).length}; chỉ vì trên cao ẩm: ${rhBad.filter(d => !lowBad.includes(d)).length}; cả hai: ${lowBad.filter(d => rhBad.includes(d)).length})`);

// --- phán theo ngưỡng đăng ký trước ---
const rate = (t: T) => (t.n ? t.on / t.n : NaN);
const t1 = rate(w.miss) >= 0.5 && rate(w.missD) >= 0.5, t2 = rate(w.cal) <= 0.5;
const t3 = rate(w.noD) <= 0.3 && wilson(w.noD.on, w.noD.n)[1] <= 0.5, t4 = rate(w.seaD) - rate(w.noD) >= 0.25;
const top = Math.max(0, ...[...new Set(w.noKeys)].map(k => w.noKeys.filter(x => x === k).length));
const enough = w.noD.n >= 10 && top <= (w.noD.n * 2) / 3;
const s = (b: boolean) => (b ? 'đạt' : 'TRƯỢT');
console.log(`\nT1 ${s(t1)} | T2 ${s(t2)} | T3 ${s(t3)} | T4 ${s(t4)} (${Math.round((rate(w.seaD) - rate(w.noD)) * 100)} điểm %) | mẫu KHÔNG ${w.noD.n} ngày, nhiều nhất một điểm ${top} -> ${enough ? 'đủ' : 'THIẾU'}`);
console.log(`KẾT LUẬN: ${!t1 || !t2 || (enough && (!t3 || !t4)) ? 'KHÔNG ĐÁNG TIN' : !enough ? 'CHƯA ĐỦ MẪU' : 'ĐÁNG TIN'}`);
