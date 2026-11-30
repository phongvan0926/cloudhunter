import { describe, it, expect } from 'vitest';
import { toDiscoverRecord } from '../scripts/import-fb-discover';
import { discoverAgreement, DISCOVER_PROMOTE } from '../scripts/fb-discover';

const SRC = {
  spotKey: 'TA_XUA_SON_LA', date: '2026-11-29', source: 'FB_DISCOVER', seaLevel: 'BELOW', do_day: 'MONG',
  gio_tren_anh_som_nhat: '06:50', gio_bai_som_nhat: '2026-11-29T07:40:00+07:00', do_tin: 0.8, can_nguoi_xem: false,
  bang_chung: [{ gio_dang: '2026-11-29T07:40:00+07:00', seaLevel: 'BELOW', bang_chung_ngay: 'DAU_GIO_ANH', khop: 'CHINH_XAC',
    gio_tren_anh: '06:50', trich: 'sáng nay', tran: [] }],
};

describe('import-fb-discover (g148e)', () => {
  it('đổi dạng, DAWN chỉ khi giờ in trên ảnh 04-09h', () => {
    const r = toDiscoverRecord(SRC);
    expect(r).toMatchObject({ id: '2026-11-29-TA_XUA_SON_LA-fbd', source: 'FB_DISCOVER', seaLevel: 'BELOW',
      thickness: 'THIN', timeOfDay: 'DAWN', observedAt: '06:50', confidence: 0.8 });
    expect(toDiscoverRecord({ ...SRC, gio_tren_anh_som_nhat: null }).timeOfDay).toBeUndefined();
    expect(toDiscoverRecord({ ...SRC, gio_tren_anh_som_nhat: '10:30' }).timeOfDay).toBeUndefined();
    expect(toDiscoverRecord({ ...SRC, seaLevel: 'KHONG_RO' }).seaLevel).toBe('UNKNOWN');
    expect(toDiscoverRecord({ ...SRC, can_nguoi_xem: true }).needsReview).toBe(true);
  });
  it('không chép đường dẫn bài hay tên người', () => {
    const s = JSON.stringify(toDiscoverRecord({ ...SRC, bang_chung: [{ ...SRC.bang_chung[0], url: 'https://facebook.com/x', ten: 'A' }] }));
    expect(s).not.toContain('facebook.com');
    expect(s).not.toContain('"ten"');
  });
  it('spotKey lạ thì báo lỗi, không im lặng', () => {
    expect(() => toDiscoverRecord({ ...SRC, spotKey: 'KHONG_CO' })).toThrow();
  });
});

describe('discoverAgreement - luật thăng hạng chốt trước', () => {
  const mk = (n: number, ok: number, days: number) => {
    const disc: any[] = [], tr: any[] = [];
    for (let i = 0; i < n; i++) {
      const date = `2026-12-${String(1 + (i % days)).padStart(2, '0')}`, key = `K${i}`;
      disc.push({ date, spotKey: key, seaLevel: 'BELOW', confidence: 0.8 });
      tr.push({ date, key, truth: i < ok ? 'SEA' : 'NO_SEA' });
    }
    return { disc, tr };
  };
  it('đủ cặp, đủ khớp, đủ ngày thì ready', () => {
    const { disc, tr } = mk(DISCOVER_PROMOTE.MIN_PAIRS, DISCOVER_PROMOTE.MIN_PAIRS, DISCOVER_PROMOTE.MIN_DAYS);
    expect(discoverAgreement(disc, tr).ready).toBe(true);
  });
  it('thiếu một cặp / khớp dưới 85% / ít ngày thì chưa', () => {
    let m = mk(DISCOVER_PROMOTE.MIN_PAIRS - 1, 14, 5); expect(discoverAgreement(m.disc, m.tr).ready).toBe(false);
    m = mk(20, 16, 5); expect(discoverAgreement(m.disc, m.tr).ready).toBe(false); // 80%
    m = mk(20, 20, 4); expect(discoverAgreement(m.disc, m.tr).ready).toBe(false);
  });
  it('nhãn yếu, cần người xem, ngoài rạng sáng không được tính', () => {
    const tr = [{ date: 'd', key: 'k', truth: 'SEA' as const }];
    for (const d of [{ confidence: 0.5 }, { confidence: 0.9, needsReview: true }, { confidence: 0.9, timeOfDay: 'NOON' }, { confidence: 0.9, seaLevel: 'UNKNOWN' }])
      expect(discoverAgreement([{ date: 'd', spotKey: 'k', seaLevel: 'BELOW', ...d } as any], tr).pairs.length).toBe(0);
  });
});
