/** Nguồn ngoài Facebook + bảng nguồn (g521f): nhãn không lộ người đăng, đứng riêng; bảng nói thật nguồn hỏng và tin chưa đủ bằng chứng. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { toWebRecord } from '../scripts/import-web-discover';
import { SourceView, STALE_HOURS, type SourceFile } from '../components/SourceStatus';

const SRC = (bc: object = {}) => ({
  spotKey: 'TA_XUA_SON_LA', date: '2026-12-28', source: 'WEB_DISCOVER', seaLevel: 'BELOW', do_day: 'DAY', gio_tren_anh_som_nhat: null,
  gio_bai_som_nhat: '2026-12-28T08:00:00+07:00', do_tin: 0.7, can_nguoi_xem: false,
  bang_chung: [{ nguon: 'youtube', url: 'https://www.youtube.com/watch?v=abcdefghijk', gio_dang: '2026-12-28T08:00:00+07:00', seaLevel: 'BELOW',
    bang_chung_ngay: 'CHU_HOM_NAY', khop: 'CHINH_XAC', trich: 'chữ của người đăng', ten: 'Nguyễn A', tran: [], ...bc }],
});

describe('toWebRecord', () => {
  it('giữ đường dẫn và nguồn, bỏ chữ và tên người đăng', () => {
    const r = toWebRecord(SRC());
    expect(r).toMatchObject({ id: '2026-12-28-TA_XUA_SON_LA-web', source: 'WEB_DISCOVER', seaLevel: 'BELOW', confidence: 0.7 });
    expect(r.evidence[0]).toMatchObject({ site: 'youtube', url: 'https://www.youtube.com/watch?v=abcdefghijk' });
    expect(JSON.stringify(r)).not.toMatch(/chữ của người đăng|Nguyễn A/);
  });
  it('đường dẫn lộ tài khoản, link Facebook, nguồn lạ thì báo lỗi', () => {
    for (const bc of [{ nguon: 'tiktok', url: 'https://www.tiktok.com/@ai.do/video/1' }, { url: 'https://www.facebook.com/x/posts/1' }, { nguon: 'la' }])
      expect(() => toWebRecord(SRC(bc))).toThrow();
    expect(() => toWebRecord(SRC({ nguon: 'tiktok', url: 'https://www.tiktok.com/@/video/1' }))).not.toThrow();
  });
  it('kho nhãn web chỉ có nhãn bóng, không có link Facebook hay tên tài khoản', () => {
    const kho = JSON.parse(readFileSync('data/observations/web-discover-reports.json', 'utf-8'));
    expect(kho.length).toBeGreaterThan(0);
    for (const r of kho) { expect(r.source).toBe('WEB_DISCOVER'); expect(r.evidence.length).toBeGreaterThan(0); }
    expect(JSON.stringify(kho)).not.toMatch(/facebook\.com|\/@[\w.]/);
  });
});

const NOW = new Date('2026-12-28T21:00:00+07:00').getTime();
const src = (key: string, ten: string, nhom: 'FB' | 'NGOAI' | 'DOI_CHIEU', tinhTrang: any, dem: object, loi: string | null = null) =>
  ({ key, ten, nhom, tinhTrang, loi, quetGanNhat: '2026-12-28T20:50:00+07:00', homNay: { ngay: '2026-12-28', ...dem }, lichSu: [{ ngay: '2026-12-28', ...dem }, { ngay: '2026-12-27', khongQuet: true }] });
const DATA = {
  capNhat: '2026-12-28T20:55:00+07:00', ngay: '2026-12-28',
  nguon: [src('fb_toi', 'Facebook tối', 'FB', 'OK', { tim: 190, doc: 25, dat: 2 }), src('youtube', 'YouTube', 'NGOAI', 'OK', { tim: 125, doc: 19, dat: 1, ngayDang: 3 }),
    src('tiktok', 'TikTok', 'NGOAI', 'HONG', { khongQuet: true }, 'Google hỏi xác minh'), src('ve_tinh', 'Vệ tinh', 'DOI_CHIEU', 'OK', { tim: 30, doc: 30, dat: 12 })],
  timLai: { truoc: { tu: '2026-11-23', den: '2026-12-27', n: 103, tim_lai: 38, ti_le: 0.369 }, sau: null, chayLai: null },
  nguonBo: [{ ten: 'Webcam', lyDo: 'Cần khoá tài khoản.', ngayThu: '2026-12-27' }],
  tinMoi: [
    { quet: '2026-12-28', ngay: '2026-12-28', nguon: 'youtube', dangLuc: '', noi: 'Tà Xùa', seaLevel: 'BELOW', url: 'https://www.youtube.com/watch?v=a', mucTin: 'CAO' },
    { quet: '2026-12-28', ngay: '2026-12-27', nguon: 'youtube', dangLuc: '', noi: 'Lảo Thẩn', seaLevel: 'BELOW', url: 'https://www.youtube.com/watch?v=b', mucTin: 'CHI_NGAY_DANG' },
    { quet: '2026-12-28', ngay: '2026-12-27', nguon: 'youtube', dangLuc: '', noi: 'Link lạ', seaLevel: 'BELOW', url: 'javascript:alert(1)', mucTin: 'CAO' }],
} as SourceFile;
const html = (d: SourceFile = DATA, now = NOW) => renderToStaticMarkup(React.createElement(SourceView, { data: d, now }));

describe('bảng nguồn', () => {
  it('kết luận trước: đếm nguồn chạy, gọi tên nguồn hỏng kèm lý do; vệ tinh không tính vào số tin', () => {
    const h = html();
    expect(h).toContain('2/3 nguồn đang chạy, 1 nguồn cần xem: TikTok. Ngày 28/12 có 3 tin đủ tin cậy.');
    expect(h).toContain('Lý do: Google hỏi xác minh');
    expect(h).toContain('Ngày 28/12 chưa quét');
  });
  it('tỉ lệ tìm lại: có số trước; chưa có số sau thì nói chưa có, không bịa', () => {
    expect(html()).toContain('38/103 (37%)');
    expect(html()).toContain('bắt đầu đếm từ 28/12');
    const sau = { tu: '2026-12-28', den: '2026-12-28', n: 0, tim_lai: 0, ti_le: null };
    expect(html({ ...DATA, timLai: { ...DATA.timLai, sau } })).toContain('chưa có tin nào thêm tay từ 28/12');
  });
  it('tin chỉ rõ ngày đăng phải ghi là không tính; bỏ link không phải https', () => {
    const h = html();
    expect(h).toContain('Đăng ngày 27/12, chưa chắc ngày chụp nên không tính');
    expect(h).toContain('Thấy ngày 28/12, độ tin cao');
    expect(h).not.toContain('javascript:');
  });
  it('bảng cũ quá giờ thì cảnh báo', () => {
    expect(html()).not.toContain('chưa được ghi mới');
    expect(html(DATA, NOW + (STALE_HOURS + 1) * 3600_000)).toContain('chưa được ghi mới');
  });
  it('chữ >= 11px, tin bấm được cao >= 44px', () => {
    const s = readFileSync('components/SourceStatus.tsx', 'utf-8');
    expect([...s.matchAll(/text-\[(\d+)px\]/g)].every(m => +m[1] >= 11)).toBe(true);
    expect(s).toMatch(/<a [^>]*min-h-11/);
  });
  it('điểm và xếp hạng không đọc nhãn web', () => {
    for (const f of ['services/cloudScoreEngine.ts', 'services/rankingService.ts', 'services/geminiService.ts'])
      expect(readFileSync(f, 'utf-8')).not.toMatch(/web-discover|WEB_DISCOVER|sources-status/);
  });
});
