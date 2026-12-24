import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { dropUnderground, terrainFollowing } from '../scripts/model-terrain';

const day = (levels: any[]) => ({ levels } as any);
const L = (h: number, rh: number, cc = 0) => ({ p: 0, h, hReal: true, t: 10, rh, cc });

describe('mặt đất mô hình (g8962, chỉ để đo)', () => {
  const src = day([L(1535, 95), L(827, 100, 100), L(2042, 60), L(3100, 10)]);
  it('N0 bỏ mực dưới đất mô hình, không sửa dữ liệu gốc', () => {
    expect(dropUnderground(src, 1430).levels!.map(l => l.h)).toEqual([1535, 2042, 3100]);
    expect(src.levels.length).toBe(4);
  });
  it('N1 hạ lớp sát đất xuống đáy thật, mực khô phía trên giữ nguyên', () => {
    expect(terrainFollowing(src, 1430, 600).levels!.map(l => l.h)).toEqual([705, 2042, 3100]);
  });
  it('N1 không dời gì khi mực đầu tiên khô hoặc đất mô hình không cao hơn đáy', () => {
    expect(terrainFollowing(day([L(1535, 60), L(2042, 95)]), 1430, 600).levels!.map(l => l.h)).toEqual([1535, 2042]);
    expect(terrainFollowing(src, 500, 600).levels!.map(l => l.h)).toEqual([827, 1535, 2042, 3100]);
  });
  it('engine không dùng phép thử này', () => {
    for (const f of ['cloudScoreEngine', 'rankingService', 'weatherService']) expect(readFileSync(`services/${f}.ts`, 'utf-8')).not.toContain('model-terrain');
  });
});
