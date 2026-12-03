/**
 * freshness - số liệu đang xem được tải LÚC NÀO, và có phải bản đã lưu trong máy không (g988e, 04/12/2026).
 *
 * Open-Meteo không mở header `Date` cho trang web (CORS), nên cảnh báo "dữ liệu cũ" dựa vào `Date` không
 * bao giờ chạy: mất mạng, service worker trả bản cũ tới 12 giờ mà màn hình y như vừa tải. Vì vậy service
 * worker (vite.config.ts) đóng giờ tải vào RIÊNG bản cất trong đệm bằng header dưới đây. Phản hồi đi thẳng
 * từ mạng không có header này, nên "có header" = "đang đọc từ đệm".
 */
export const FETCHED_AT_HEADER = 'x-ch-fetched-at';

/** Giờ tải (ms) nếu phản hồi này lấy từ đệm của service worker; null = vừa tải từ mạng (hoặc không rõ). */
export function cachedStampOf(res: { headers?: { get(name: string): string | null } }): number | null {
  const v = Number(res.headers?.get(FETCHED_AT_HEADER) || NaN);
  return Number.isFinite(v) && v > 0 ? v : null;
}

/** Quá mốc này thì tô vàng nhắc tra lại (quy ước hiển thị: mô hình toàn cầu chạy lại 6 giờ một lần). */
export const OLD_AFTER_MS = 6 * 3600_000;

const vnStamp = (ms: number) => {
  const d = new Date(ms + 7 * 3600_000).toISOString();
  return `${d.slice(11, 16)} ngày ${+d.slice(8, 10)}/${+d.slice(5, 7)}`;
};

export function ageText(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 1) return 'vừa xong';
  if (min < 60) return `${min} phút trước`;
  const h = Math.floor(min / 60);
  return h < 48 ? `${h} giờ trước` : `${Math.floor(h / 24)} ngày trước`;
}

/** Dòng "số liệu tải lúc..." cạnh phán quyết. `warn` = tô vàng: bản lưu trong máy đã cũ, hoặc đã quá 6 giờ. */
export function freshnessLine(fetchedAt: number, fromCache: boolean, now: number): { text: string; warn: boolean } {
  const age = now - fetchedAt;
  const old = age >= OLD_AFTER_MS;
  let text = `Số liệu tải lúc ${vnStamp(fetchedAt)} giờ VN (${ageText(age)}).`;
  if (fromCache) text += ' Đây là BẢN ĐÃ LƯU trong máy vì mạng mất hoặc quá chậm, chưa phải dự báo mới nhất.';
  else if (old) text += ' Mô hình đã chạy lại từ đó, nên bấm tra lại trước khi đi.';
  return { text, warn: fromCache || old };
}
