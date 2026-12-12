import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { quickGlance } from '../services/quickGlance';

const base: any = { T_valley: '12.5°C', Td_valley: '11.0°C', precip_dawn_mm: 0.4, cloud_low_pct: 63.4 };
describe('quickGlance (chỉ hiển thị)', () => {
  it('tính chênh nhiệt - điểm sương và làm tròn mây thấp', () => {
    const g = Object.fromEntries(quickGlance(base).map(i => [i.key, i.value]));
    expect(g.spread).toBe('1.5°C'); expect(g.cloudLow).toBe('63%'); expect(g.rain).toBe('0.4 mm');
  });
  it('thiếu số thì "chưa có", không đoán', () => {
    const g = Object.fromEntries(quickGlance({ T_valley: '12°C', Td_valley: 'N/A' } as any).map(i => [i.key, i.value]));
    expect(g).toEqual({ rain: 'chưa có', cloudLow: 'chưa có', spread: 'chưa có' });
  });
  it('kèm % kịch bản mưa khi có ensemble', () => {
    expect(quickGlance(base, 40)[0].value).toBe('0.4 mm · 40% kịch bản');
  });
  it('engine không đọc quickGlance', () => {
    for (const f of ['services/cloudScoreEngine.ts', 'services/rankingService.ts']) expect(readFileSync(f, 'utf8')).not.toContain('quickGlance');
  });
});
