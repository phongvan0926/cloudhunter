/**
 * khau-pha-probe.ts - soi TỪNG ĐẦU VÀO làm ra "mù" ở một điểm (phiếu g8962, ca Khau Phạ 24/12/2026). Chỉ đo, không đổi engine.
 * Hai nguồn: Single Runs (lần chạy trước giờ chụp, gần thứ app đã thấy) và historical-forecast (gần lead 0).
 *   npx --no-install vite-node scripts/khau-pha-probe.ts <file-ra.json>
 */
import { writeFileSync } from 'fs';
import { aggregateDayModel, makeHourlyBlock, HOURLY_VARS, OBSERVER_VARS, addDaysStr } from '../services/weatherService';
import { computeCloudBase, computeInversion, levelAtObserver, observerInCloud, scoreOneModel, combineModels, valleySaturation, rootedLowLayer } from '../services/cloudScoreEngine';
import { countCallsAs } from './count-calls';
countCallsAs('khau-pha-probe');
const D = '2026-12-24', P = addDaysStr(D, -1);
const MODELS = ['gfs_seamless', 'icon_seamless', 'ukmo_seamless'];
const SITES = [
  { n: 'cũ 940 m', lat: 21.758, lon: 104.275, obs: 940, val: 600 },
  { n: 'mới 1282 m', lat: 21.75493, lon: 104.26532, obs: 1282, val: 600 },
];
const VARS = [...new Set([...HOURLY_VARS, ...OBSERVER_VARS])].join(',');
const out: any = {};
async function j(url: string) { const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); const t = await r.text(); if (!r.ok) throw new Error(`HTTP ${r.status} ${t.slice(0, 200)}`); return JSON.parse(t); }
async function main() {
  for (const s of SITES) for (const [src, base, extra] of [
    ['run 23/12 06Z', 'https://single-runs-api.open-meteo.com/v1/forecast', '&run=2026-12-23T06:00&forecast_days=3'],
    ['run 23/12 00Z', 'https://single-runs-api.open-meteo.com/v1/forecast', '&run=2026-12-23T00:00&forecast_days=3'],
    ['historical', 'https://historical-forecast-api.open-meteo.com/v1/forecast', `&start_date=${P}&end_date=${D}`],
  ] as const) {
    console.log(`\n##### ${s.n} (đáy ${s.val} m) | ${src}`);
    const per: any[] = [];
    for (const m of MODELS) {
      try {
        const d = await j(`${base}?latitude=${s.lat}&longitude=${s.lon}&elevation=${s.val}&hourly=${VARS}&models=${m}&timezone=Asia%2FBangkok${extra}`);
        const raw: any = {}; for (const [k, v] of Object.entries<any>(d.hourly)) raw[k === 'time' ? k : k + '_' + m] = v;
        const b = makeHourlyBlock(raw), a = aggregateDayModel(b, b, m, D, P);
        if (!a) { console.log(`  ${m}: thiếu dữ liệu`); continue; }
        const ctx: any = { valleyElevation: s.val, observerAlt: s.obs, zone: 'A_CLOUD_TRAP', lat: s.lat };
        const r = scoreOneModel(m as any, a, ctx, D), inv = computeInversion(a, s.val);
        per.push(r); out[`${s.n}|${src}|${m}`] = a;
        console.log(`  ${m}: ${r.status} ${r.score} mặt mây ${r.cloudTop} | T ${a.t_valley_dawn} Td ${a.td_valley_dawn} đáy mây ${computeCloudBase(a, s.val)} | mây thấp ${a.cloud_low_dawn}% giữa ${a.cloud_mid_dawn}% | nắp ${inv.strength} +${inv.anomaly} ở ${inv.height}${inv.ramp ? ' (dốc)' : ''} | bão hoà ${valleySaturation(a, s.val).saturated} bám đáy ${rootedLowLayer(a, s.val).rooted} | mưa đêm ${a.precip_night} sáng ${a.precip_dawn} gió850 ${a.wind850_dawn_max}`);
        const lv = levelAtObserver(a, ctx, 250);
        console.log(`     đọc tại chỗ đứng: ${lv ? `mực ${lv.h} m (${lv.h - s.obs} m) RH ${lv.rh} cc ${lv.cc}` : 'không'} => trong mây ${observerInCloud(a, ctx)}`);
        console.log('     ' + a.levels!.map(l => `${l.p}:${l.h}m T${l.t} RH${l.rh} cc${l.cc}`).join(' | '));
      } catch (e: any) { console.log(`  ${m}: LỖI ${e.message}`); }
      await new Promise(r => setTimeout(r, 1200));
    }
    if (per.length) { const c = combineModels(per); console.log(`  GỘP: ${c.status} ${c.score} mặt mây ${c.cloudTop} đồng thuận ${c.agreement}`); }
  }
  for (const s of SITES) for (const m of MODELS) {
    try { const d = await j(`https://api.open-meteo.com/v1/forecast?latitude=${s.lat}&longitude=${s.lon}&elevation=nan&hourly=temperature_2m&models=${m}&forecast_days=1`);
      console.log(`ô lưới ${s.n} ${m}: tâm ${d.latitude},${d.longitude} độ cao ${d.elevation}`); } catch (e: any) { console.log(`ô lưới ${m}: ${e.message}`); }
  }
  writeFileSync(process.argv[2], JSON.stringify(out));
}
main();
