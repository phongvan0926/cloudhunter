/**
 * errorText - đổi lỗi mạng thô thành lời người đi phượt hiểu được (g988e, 04/12/2026).
 * Chỉ đổi chữ ở MÀN HÌNH: thông điệp ném ra ở tầng dịch vụ giữ nguyên vì script chụp đọc lý do trong đó.
 * Trả null = không nhận ra, nơi gọi giữ lời cũ.
 */
export interface FriendlyError {
  kind: 'daily' | 'hourly' | 'rate' | 'offline' | 'server';
  text: string;
  autoRetry: boolean;   // chỉ giới hạn ngắn hạn mới đáng tự thử lại sau 30 giây
}

const hostOf = (msg: string) => msg.match(/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i)?.[1] ?? 'máy chủ dữ liệu';

export function friendlyError(raw: string): FriendlyError | null {
  const msg = String(raw || '');
  if (/daily (api )?request limit/i.test(msg)) {
    return { kind: 'daily', autoRetry: false, text: 'Hết lượt gọi miễn phí trong NGÀY của Open-Meteo cho mạng bạn đang dùng. Thử lại ngay không có tác dụng: hạn mức mở lại lúc 07:00 sáng (giờ VN). Đổi sang mạng khác (wifi sang 4G hoặc ngược lại) thường dùng được ngay.' };
  }
  if (/hourly (api )?request limit/i.test(msg)) {
    return { kind: 'hourly', autoRetry: false, text: 'Hết lượt gọi miễn phí trong GIỜ này của Open-Meteo cho mạng bạn đang dùng. Đợi sang giờ kế tiếp rồi thử lại, hoặc đổi mạng.' };
  }
  if (/\b429\b/.test(msg)) {
    return { kind: 'rate', autoRetry: true, text: `${hostOf(msg)} đang giới hạn số lần gọi từ mạng bạn đang dùng. Đợi khoảng một phút rồi thử lại.` };
  }
  if (/failed to fetch|fetch failed|networkerror|load failed|network request failed|không trả lời sau/i.test(msg)) {
    return { kind: 'offline', autoRetry: false, text: `Không kết nối được tới ${hostOf(msg) === 'máy chủ dữ liệu' ? 'máy chủ dữ liệu' : hostOf(msg)}. Kiểm tra sóng hoặc wifi rồi thử lại.` };
  }
  if (/HTTP 5\d\d/.test(msg)) {
    return { kind: 'server', autoRetry: false, text: `${hostOf(msg)} đang trục trặc ở phía họ. Thử lại sau vài phút.` };
  }
  return null;
}
