/**
 * wide-sea-load.ts - lấy cờ "biển mây diện rộng" cho bản chụp tối mà không đụng hạn mức phút của Open-Meteo
 * (06/12/2026, phiếu ga994). Tối 05/12 cờ được gọi ngay sau bảng xếp hạng (~800 lượt quy đổi, hạn mức 600/phút) nên
 * nhận 429 và bản chụp không có cờ. Nghỉ trước khi gọi, thử lại một lần; vẫn hỏng thì ghi lý do vào bản chụp.
 */
import { loadWithShadow } from './week-shadow-load';

export const WIDE_SEA_WAITS_MS = [75_000, 120_000];

export async function loadWideSea<T>(fetcher: () => Promise<T>, log: (m: string) => void, sleep?: (ms: number) => Promise<void>): Promise<T | { error: string }> {
  try {
    const r = await loadWithShadow({ shadow: fetcher, plain: null, waits: WIDE_SEA_WAITS_MS, sleep, log: m => log(`cờ diện rộng: ${m.replace(/bóng/g, 'cờ')}`) });
    return r.rows;
  } catch (e: any) {
    return { error: String(e?.message || e) };
  }
}
