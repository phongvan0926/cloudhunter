import { describe, it, expect } from 'vitest';
import { snapshotBeforeDawn, snapshotShortLead, satelliteTruth, satelliteTruthLegacy, dawnRank, stats, type Truth } from '../scripts/truth-rules';
import { verifyRun } from '../services/verificationService';
import { vnTodayStr, addDaysStr } from '../services/weatherService';
import { readFileSync } from 'fs';
import { MOUNTAIN_DB } from '../constants/mountains';

describe('luật sự thật của calibrate (g65c8)', () => {
  it('bản chụp phải trước 04:00 giờ VN ngày được chấm', () => {
    expect(snapshotBeforeDawn('2026-10-10', '2026-10-09T12:00:00Z')).toBe(true);   // 19:00 hôm trước
    expect(snapshotBeforeDawn('2026-10-10', '2026-10-09T20:59:00Z')).toBe(true);   // 03:59
    expect(snapshotBeforeDawn('2026-10-10', '2026-10-09T21:00:00Z')).toBe(false);  // 04:00
    expect(snapshotBeforeDawn('2026-08-23', '2026-08-24T05:29:44Z')).toBe(false);  // chụp hôm sau
    expect(snapshotBeforeDawn('2026-10-10', undefined)).toBe(false);
    expect(snapshotShortLead('2026-10-10', '2026-10-09T18:30:00Z')).toBe(true);    // 01:30
    expect(snapshotShortLead('2026-10-10', '2026-10-09T12:00:00Z')).toBe(false);
  });
  it('vệ tinh: SEA_MARGINAL cao hơn chỗ đứng hoặc thiếu số thì loại, BLOCKED_HIGH loại', () => {
    const m = (top: number | null) => satelliteTruth({ verdict: 'SEA_MARGINAL', cloudTopMedian_m: top, observerAlt: 2800 });
    expect(m(2800)).toBe('SEA');
    expect(m(2801)).toBeNull();
    expect(m(null)).toBeNull();
    expect(satelliteTruth({ verdict: 'BLOCKED_HIGH' })).toBeNull();
    expect(satelliteTruth({ verdict: 'SEA_CONFIRMED' })).toBe('SEA');
    expect(satelliteTruth({ verdict: 'FOGGED_IN' })).toBe('NO_SEA');
    expect(satelliteTruthLegacy({ verdict: 'SEA_MARGINAL' })).toBe('SEA');         // luật đóng băng
  });
  it('báo cáo rạng sáng xếp trên báo cáo trưa chiều', () => {
    expect(dawnRank('DAWN')).toBeGreaterThan(dawnRank('AFTERNOON'));
    expect(dawnRank(undefined)).toBe(dawnRank('DAWN'));
  });
  it('số đo: luôn nói không thì Peirce 0 dù đúng nhiều', () => {
    const rows: { date: string; truth: Truth }[] = [{ date: 'a', truth: 'SEA' }, ...['b', 'b', 'c'].map(date => ({ date, truth: 'NO_SEA' as Truth }))];
    const s = stats(rows, () => false);
    expect([s.acc, s.baseRate, s.balanced, s.peirce, s.days, s.seaDays]).toEqual([0.75, 0.25, 0.5, 0, 3, 1]);
  });
  it('spots.json: điểm nào cũng có đáy thung lũng kèm nguồn, khớp thư viện', () => {
    const spots = JSON.parse(readFileSync('data/spots.json', 'utf-8'));
    expect(spots.length).toBe(Object.keys(MOUNTAIN_DB).length);
    expect(spots.filter((s: any) => typeof s.valleyElevation !== 'number' || !s.valleySrc).map((s: any) => s.key)).toEqual([]);
  });
  it('đối chiếu ERA5: ngày đoán FOG không tính là biển mây và không chấm đúng/sai', async () => {
    const d = addDaysStr(vnTodayStr(), -10);
    const orig = globalThis.fetch;
    globalThis.fetch = (async () => ({ ok: true, json: async () => ({ hourly: { time: [`${d}T05:00`], cloud_cover_low: [90] } }) })) as any;
    try {
      const r = await verifyRun({ locationName: 'T', weather_data_source: { lat: 21, lon: 104 }, dailyForecasts: [{ date: d, status_code: 'FOG', score: 10 }] } as any);
      expect(r.days[0].predictedCloudSea).toBe(false);
      expect(r.days[0].hit).toBeNull();
      expect([r.hits, r.misses, r.pending, r.unjudged]).toEqual([0, 0, 0, 1]);
    } finally { globalThis.fetch = orig; }
  });
});
