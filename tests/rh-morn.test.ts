import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { medianRh } from '../services/rankingService';

// g61ca (12/12/2026): % ẩm 07-09h đáy thung lũng chỉ để GHI bản chụp (giả thuyết RH sáng, NHAT-KY-HIEU-CHINH 12/12).
describe('rhMorn (chỉ ghi, không vào engine)', () => {
  it('trung vị qua mô hình, bỏ NaN/thiếu, rỗng thì null (không gán 0)', () => {
    expect(medianRh({ a: { rh2m_valley_morning: 80 }, b: { rh2m_valley_morning: 70 }, c: { rh2m_valley_morning: 90 } })).toBe(80);
    expect(medianRh({ a: { rh2m_valley_morning: 80 }, b: { rh2m_valley_morning: NaN }, c: {} })).toBe(80);
    expect(medianRh({ a: { rh2m_valley_morning: 71 }, b: { rh2m_valley_morning: 80 } })).toBe(76);
    expect(medianRh({ a: { rh2m_valley_morning: NaN }, b: {} })).toBeNull();
    expect(medianRh({})).toBeNull();
  });
  it('engine/xếp hạng không đọc trường này (đột biến: nếu ai nối vào điểm thì đỏ)', () => {
    for (const f of ['services/cloudScoreEngine.ts', 'services/capWatch.ts']) {
      expect(readFileSync(f, 'utf8')).not.toMatch(/rh2m_valley_morning|rhMorn/);
    }
    const rk = readFileSync('services/rankingService.ts', 'utf8');
    expect(rk.match(/rh2m_valley_morning|rhMorn/g)!.length).toBeLessThan(8); // chỉ khai báo + tính + ghi
    expect(rk).not.toMatch(/isWorthGoing\([^)]*rhMorn/);
  });
});
