/**
 * fog-count.ts - đếm ca CÓ biển mây (người đi + Facebook) mà bản chụp không khuyên đi, đợt FOG (g6fce, 24/12/2026).
 * 0 gọi mạng. Kiểu a: mặt mây dự báo >= chỗ đứng. Kiểu b: mặt mây dưới chỗ đứng mà vẫn FOG (cổng observerInCloud).
 *   npx --no-install vite-node scripts/fog-count.ts [ngày-cuối]
 */
import { HIGH_PEAK_WIND_ALT } from '../services/cloudScoreEngine';
import { fogRows, snapWorth, FogRow } from './fog-rows';

const until = process.argv.slice(2).find(a => /^\d{4}-\d\d-\d\d$/.test(a)) ?? '2026-12-23';
const { rows, noSnap } = fogRows(until);
const human = rows.filter(r => r.src !== 'vệ tinh');
const sea = human.filter(r => r.truth), miss = sea.filter(r => !snapWorth(r.snap));
console.log(`Tới ${until}: người đi + FB có bản chụp ${human.length} điểm-ngày (thiếu bản chụp ${noSnap}); CÓ biển mây ${sea.length}, bỏ sót ${miss.length}`);
const by: Record<string, number> = {};
for (const r of miss) by[r.snap.status] = (by[r.snap.status] ?? 0) + 1;
console.log('Bỏ sót theo trạng thái:', JSON.stringify(by));
const line = (r: FogRow) => `  ${r.date} ${r.key.padEnd(18)} ${r.src.padEnd(8)} đứng ${r.alt} mặt mây ${r.snap.cloudTop ?? '-'} ΔH ${r.snap.deltaH ?? '-'} điểm ${r.snap.score} đồng thuận ${r.snap.agreement} | `
  + (r.snap.perModel ?? []).map((p: any) => `${p.model.split('_')[0]} ${p.status} ${p.cloudTop ?? '-'}`).join(', ');
const show = (t: string, s: FogRow[]) => {
  console.log(`\n${t}: ${s.length} (người đi ${s.filter(r => r.src === 'người đi').length}, FB ${s.filter(r => r.src === 'facebook').length}, ${new Set(s.map(r => r.date)).size} ngày)`);
  s.forEach(r => console.log(line(r)));
};
const dh = (r: FogRow) => r.snap.deltaH as number | null | undefined;
const fog = miss.filter(r => r.snap.status === 'FOG');
show('FOG kiểu a (mặt mây >= chỗ đứng)', fog.filter(r => typeof dh(r) === 'number' && dh(r)! <= 0));
show('FOG kiểu b (mặt mây dưới chỗ đứng, cổng chặn)', fog.filter(r => typeof dh(r) === 'number' && dh(r)! > 0));
show('FOG không rõ (bản chụp không ghi mặt mây)', fog.filter(r => typeof dh(r) !== 'number'));
const dis = miss.filter(r => r.snap.status === 'DISSIPATING');
const hdc = (r: FogRow) => r.alt >= HIGH_PEAK_WIND_ALT && typeof dh(r) === 'number' && dh(r)! > 0;
show(`DISSIPATING trong phạm vi H-ĐC (đứng >= ${HIGH_PEAK_WIND_ALT} m, trên mặt mây)`, dis.filter(hdc));
show('DISSIPATING ngoài H-ĐC, điểm thấp', dis.filter(r => r.alt < HIGH_PEAK_WIND_ALT));
show('DISSIPATING ngoài H-ĐC, đỉnh cao nhưng mặt mây >= chỗ đứng hoặc không có', dis.filter(r => r.alt >= HIGH_PEAK_WIND_ALT && !hdc(r)));
const no = human.filter(r => !r.truth);
console.log(`\nKHÔNG biển mây: ${no.length} (FOG ${no.filter(r => r.snap.status === 'FOG').length}, DISSIPATING ${no.filter(r => r.snap.status === 'DISSIPATING').length}); khuyên nhầm ${no.filter(r => snapWorth(r.snap)).length}; ${no.filter(r => r.key === 'FANSIPAN').length} ở Fansipan`);
