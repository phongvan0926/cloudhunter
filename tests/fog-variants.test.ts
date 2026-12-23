import { describe, it, expect } from 'vitest';
import { inversionBase, estimateCloudTop, observerInCloud } from '../services/cloudScoreEngine';

const lv = (h: number, t: number, rh: number, cc = 0) => ({ h, t, rh, cc });
const day = (levels: any[]) => ({ t_valley_dawn: 15, td_valley_dawn: 14.5, cloud_low_dawn: 90, rh2m_valley_night: 97, levels } as any);

describe('đợt FOG g6fce: biến thể đo, mặc định tắt', () => {
  // ẩm tới 2.000 m, lớp ổn định từ 1.500 m lên 2.000 m, ấm nhất (so với chuẩn) ở 2.000 m rồi lạnh đi
  const m = day([lv(800, 12.5, 97, 90), lv(1500, 9, 95, 90), lv(2000, 11, 85, 60), lv(2500, 7, 40)]);
  it('Ha: chân nghịch nhiệt là 1.500 m, mặt mây hạ từ 2.150 xuống 1.500; tắt cờ thì như cũ', () => {
    expect(inversionBase(m, 500, 2000)).toBe(1500);
    expect(estimateCloudTop(m, 500)).toBe(2150);
    expect(estimateCloudTop(m, 500, { capAtBase: true })).toBe(1500);
  });
  it('Hb: mực ẩm dưới chân 200 m không còn đại diện cho chỗ đứng khi phía trên khô; tắt cờ thì như cũ', () => {
    const n = day([lv(1500, 9, 95, 80), lv(2000, 11, 40)]);
    const ctx = { valleyElevation: 500, observerAlt: 1740, zone: 'A_CLOUD_TRAP' } as any;
    expect(observerInCloud(n, ctx)).toBe(true);
    expect(observerInCloud(n, ctx, undefined, true)).toBe(false);
    // không có mực kẹp phía trên thì đọc như cũ
    expect(observerInCloud(day([lv(1500, 9, 95, 80)]), { ...ctx, observerAlt: 1700 }, undefined, true)).toBe(true);
  });
});
