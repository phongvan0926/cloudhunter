/**
 * worthRule.ts - luật "đáng đi" U: đếm mô hình đặt mặt mây thấp hơn chỗ đứng (phiếu gc154, đăng ký trước 26/12/2026
 * trong NHAT-KY-HIEU-CHINH.md). Hàm thuần, chỉ dùng kết quả engine đã có, không thêm lượt gọi mạng.
 */
import type { CloudSeaStatus } from '../types';

/** Ba mô hình của bảng xếp hạng. Trang một điểm có 6 mô hình nhưng luật U chỉ đếm đúng 3 mô hình này. */
export const TOP_VOTE_MODELS = ['gfs_seamless', 'icon_seamless', 'ukmo_seamless'];
/** Mặt mây phải thấp hơn chỗ đứng hơn chừng này (cùng biên ΔH của luật cũ). */
export const TOP_VOTE_MARGIN_M = 100;
/** Từ độ cao này trở lên cần cả 3 mô hình; thấp hơn cần 2. */
export const TOP_VOTE_HIGH_ALT = 2200;

export interface TopVote { below: number; need: number; total: number; ok: boolean }

export function topVote(input: {
  status: CloudSeaStatus | string; observerAlt: number;
  perModel: { model: string; cloudTop: number | null | undefined }[];
}): TopVote {
  const used = input.perModel.filter(m => TOP_VOTE_MODELS.includes(m.model));
  const below = used.filter(m => typeof m.cloudTop === 'number' && m.cloudTop < input.observerAlt - TOP_VOTE_MARGIN_M).length;
  const need = input.observerAlt >= TOP_VOTE_HIGH_ALT ? 3 : 2;
  const blocked = input.status === 'RAIN' || input.status === 'CLEAR' || input.status === 'UNKNOWN';
  return { below, need, total: used.length, ok: !blocked && below >= need };
}
