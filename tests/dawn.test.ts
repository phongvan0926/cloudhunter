// Hồi quy đợt kiểm toán 02/12/2026 (N4, V1, V4 đèo, N10, N2, N5).
import { describe, it, expect } from 'vitest';
import { nextDawnDate, dawnStillAhead, isNearMiss, waypointNote } from '../services/dawn';
import { recommendPosition, verdictOf, STATUS_TEXT } from '../services/cloudScoreEngine';
import { aggregateDayModel } from '../services/weatherService';
import { addPeakKms } from '../services/routeService';
import { slideRiskQD18 } from '../services/slideService';
import type { StatusCode } from '../types';

const vn = (hm: string, d = '2026-12-02') => new Date(`${d}T${hm}:00+07:00`);

describe('mốc giờ buổi sáng săn mây', () => {
  it('nextDawnDate: trước 4h là sáng hôm nay, từ 4h là sáng mai (giờ VN)', () => {
    expect(nextDawnDate(vn('00:05'))).toBe('2026-12-02');
    expect(nextDawnDate(vn('01:30'))).toBe('2026-12-02');
    expect(nextDawnDate(vn('03:59'))).toBe('2026-12-02');
    expect(nextDawnDate(vn('04:00'))).toBe('2026-12-03');
    expect(nextDawnDate(vn('21:00'))).toBe('2026-12-03');
    expect(nextDawnDate(vn('21:00', '2026-12-31'))).toBe('2027-01-01');
  });
  it('dawnStillAhead: sáng hôm nay chỉ còn trước 9h', () => {
    expect(dawnStillAhead('2026-12-02', vn('02:00'))).toBe(true);
    expect(dawnStillAhead('2026-12-02', vn('08:59'))).toBe(true);
    expect(dawnStillAhead('2026-12-02', vn('09:00'))).toBe(false);
    expect(dawnStillAhead('2026-12-02', vn('21:00'))).toBe(false);
    expect(dawnStillAhead('2026-12-03', vn('21:00'))).toBe(true);
    expect(dawnStillAhead('2026-12-01', vn('00:30'))).toBe(false);
  });
});

describe('câu chữ không hứa biển mây khi trạng thái ngày không có biển mây', () => {
  const all = Object.keys(STATUS_TEXT) as StatusCode[];
  it('mọi trạng thái x ΔH', () => {
    for (const st of all) for (const dh of [-300, 0, 150, 250, 400]) {
      const v = verdictOf(st);
      const note = waypointNote(1500 + dh, 'đỉnh', 1500, st, STATUS_TEXT[st]);
      const rec = recommendPosition(dh, 1500, { observerAlt: 1500 + dh } as Parameters<typeof recommendPosition>[2], st);
      if (v !== 'SEA') expect(note.tone, `${st} ${dh}`).not.toBe('above');
      if (v === 'BLOCKED') { expect(note.tone).toBe('blocked'); expect(rec).toContain('không cứu được'); }
      if (v !== 'SEA' && v !== 'BLOCKED' && dh > 250) expect(rec, `${st} ${dh}`).toContain('chưa chắc có biển mây');
      if (v === 'SEA' && dh > 200) expect(note.tone).toBe('above');
    }
  });
  it('isNearMiss chỉ cho ngày engine kết luận có mây dưới chân', () => {
    for (const st of all) {
      expect(isNearMiss({ worth_going: false, score: 80, status_code: st })).toBe(verdictOf(st) === 'SEA');
      expect(isNearMiss({ worth_going: true, score: 80, status_code: st })).toBe(false);
    }
  });
});

describe('thiếu hẳn mây / mưa / gió thì mô hình không có dữ liệu ngày đó (không gán 0)', () => {
  const run = (missing?: { block: 'valley' | 'observer'; v: string }) => {
    const mk = (block: 'valley' | 'observer') => ({
      time: ['2026-11-04T22:00', '2026-11-05T06:00'],
      get: (v: string) => missing && missing.block === block && missing.v === v ? null : [10, 10],
    });
    return aggregateDayModel(mk('valley') as any, mk('observer') as any, 'gfs_seamless', '2026-11-05', '2026-11-04');
  };
  it('đủ biến -> có kết quả', () => { expect(run()).not.toBeNull(); });
  it.each([
    ['valley', 'cloud_cover_low'], ['valley', 'cloud_cover_mid'], ['observer', 'cloud_cover_high'],
    ['valley', 'precipitation'], ['observer', 'wind_speed_850hPa'], ['valley', 'wind_speed_925hPa'],
  ] as const)('thiếu %s %s -> null', (block, v) => { expect(run({ block, v })).toBeNull(); });
});

describe('lấy mẫu mọi đỉnh đèo', () => {
  it('hai đèo xa mẫu đều được thêm; đèo gần mẫu (< 3 km) thì không trùng', () => {
    const kms = [0, 20, 40, 60];
    addPeakKms(kms, [10, 30, 41]);
    expect(kms).toContain(10); expect(kms).toContain(30); expect(kms).not.toContain(41);
  });
});

describe('sạt lở: mưa nhiều hơn hoặc lâu hơn không bao giờ làm mức tụt', () => {
  const risk = (rain24h: number, wet: number) => slideRiskQD18({ rain24h, rainPrior: [0, 1, 2].map(i => (i < wet ? 10 : 0)) });
  const rank = (r: number, w: number) => ({ LEVEL: 2, NO_PRIOR: 1 } as Record<string, number>)[risk(r, w).status] ?? 0;
  const hi = (r: number, w: number, k: 'kv12' | 'kv34') => risk(r, w)[k]?.[1] ?? 0;
  const rains = [50, 100, 150, 200, 201, 300, 400, 401, 600];
  const check = (f: (r: number, w: number) => number) => {
    for (const [i, r] of rains.entries()) for (let w = 0; w <= 3; w++) {
      if (w > 0) expect(f(r, w), `${r}mm ${w} ngày`).toBeGreaterThanOrEqual(f(r, w - 1));
      if (i > 0) expect(f(r, w), `${r}mm ${w} ngày`).toBeGreaterThanOrEqual(f(rains[i - 1], w));
    }
  };
  it('trạng thái đơn điệu', () => check(rank));
  it.each(['kv12', 'kv34'] as const)('cấp cao nhất %s đơn điệu', k => check((r, w) => hi(r, w, k)));
});
