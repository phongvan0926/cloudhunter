/** Luật nguồn bóng FB_DISCOVER (import-fb-discover.ts ghi, calibrate.ts đọc). Chốt trước 30/11/2026,
 *  NHAT-KY-HIEU-CHINH.md mục 30/11 (phiếu g148e). Đừng chỉnh các số này theo kết quả chấm. */
import { MOUNTAIN_DB } from '../constants/mountains';
import { fbUsable } from './fb-auto';

const DAY: Record<string, string> = { DAY: 'THICK', MONG: 'THIN', LUA_THUA: 'SPARSE' };

/** Đổi một nhãn gộp của bộ thu thành bản ghi kho. Thuần, có test. */
export function toDiscoverRecord(r: any) {
  if (!MOUNTAIN_DB[r.spotKey]) throw new Error(`spotKey lạ: ${r.spotKey}`);
  const first: string | null = r.gio_tren_anh_som_nhat ?? null;
  // Chỉ giờ IN TRÊN ẢNH trong 04-09h mới là DAWN thật; còn lại để trống như các bài MXH khác.
  const dawn = !!first && first >= '04:00' && first <= '09:00';
  return {
    id: `${r.date}-${r.spotKey}-fbd`,
    spotKey: r.spotKey, locationName: MOUNTAIN_DB[r.spotKey].name, date: r.date,
    source: 'FB_DISCOVER',
    seaLevel: r.seaLevel === 'KHONG_RO' ? 'UNKNOWN' : r.seaLevel,
    thickness: DAY[r.do_day] ?? undefined,
    ...(dawn ? { timeOfDay: 'DAWN', observedAt: first } : {}),
    confidence: r.do_tin,
    needsReview: r.can_nguoi_xem || undefined,
    // Chỉ toàn bài bán phòng/tour/tổng hợp tin (cổng v2 14/12): thiên về "có mây", phải tách khi chấm thăng hạng.
    sellerOnly: r.chi_ban_hang || undefined,
    firstPostAt: r.gio_bai_som_nhat,
    evidence: (r.bang_chung || []).map((b: any) => ({
      postType: b.loai_bai, postedAt: b.gio_dang, seaLevel: b.seaLevel, dateEvidence: b.bang_chung_ngay, match: b.khop,
      stamp: b.gio_tren_anh ?? undefined, text: b.loai_bai === 'BAN_HANG' ? undefined /* quảng cáo hay kèm tên cơ sở; kho công khai */ : b.trich, caps: b.tran,
    })),
  };
}

export const DISCOVER_PROMOTE = { MIN_PAIRS: 15, MIN_AGREE: 0.85, MIN_DAYS: 5 };

const sea = (s: string) => s === 'BELOW' || s === 'AT_EYE';

/** So nhãn FB_DISCOVER đủ tin với nhãn tin cậy cùng điểm-ngày. `trusted`: {date,key,truth:'SEA'|'NO_SEA'}. */
export function discoverAgreement(
  discover: { date: string; spotKey: string; seaLevel: string; confidence: number; needsReview?: boolean; timeOfDay?: string; sellerOnly?: boolean }[],
  trusted: { date: string; key: string; truth: 'SEA' | 'NO_SEA' }[],
) {
  const pairs: { date: string; key: string; discover: string; truth: string; agree: boolean; seller: boolean }[] = [];
  for (const d of discover) {
    if (!fbUsable(d) || (d.timeOfDay && d.timeOfDay !== 'DAWN')) continue;
    const t = trusted.find(x => x.date === d.date && x.key === d.spotKey);
    if (!t) continue;
    pairs.push({ date: d.date, key: d.spotKey, discover: d.seaLevel, truth: t.truth, agree: sea(d.seaLevel) === (t.truth === 'SEA'), seller: !!d.sellerOnly });
  }
  const agree = pairs.filter(p => p.agree).length;
  const days = new Set(pairs.map(p => p.date)).size;
  const rate = pairs.length ? agree / pairs.length : NaN;
  const ready = pairs.length >= DISCOVER_PROMOTE.MIN_PAIRS && rate >= DISCOVER_PROMOTE.MIN_AGREE && days >= DISCOVER_PROMOTE.MIN_DAYS;
  return { pairs, agree, days, rate, ready };
}
