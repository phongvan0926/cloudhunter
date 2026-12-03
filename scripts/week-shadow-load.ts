/**
 * week-shadow-load.ts - lấy bản chụp tuần KÈM bóng 6 mô hình mà không đụng hạn mức phút của Open-Meteo
 * (04/12/2026, phiếu g2efe).
 *
 * Đo 28/11 -> 02/12: bóng (~1.400 lượt quy đổi) được gọi chưa tới 2 giây sau bản chụp chính (~800 lượt), trong khi hạn mức
 * là 600 lượt/phút, nên Open-Meteo trả 429 cả 5 lần và bản chụp tuần lùi về 3 mô hình. Nay NGHỈ trước lượt đầu cho qua
 * cửa sổ một phút, rồi thử lại thưa dần; hết lượt mới lùi về 3 mô hình. Chỉ là nhịp gọi: không đổi cách chấm.
 */
export const SHADOW_WAITS_MS = [75_000, 120_000, 300_000];   // nghỉ TRƯỚC từng lượt gọi bóng
export const PLAIN_WAIT_MS = 75_000;

export interface ShadowLoadOpts<T> {
  shadow: () => Promise<T>;
  plain: (() => Promise<T>) | null;   // null = không được lùi về 3 mô hình, hết lượt thì ném lỗi
  log: (msg: string) => void;
  sleep?: (ms: number) => Promise<void>;
  waits?: number[];
  plainWait?: number;
}

export async function loadWithShadow<T>(o: ShadowLoadOpts<T>): Promise<{ rows: T; shadowError: string | null }> {
  const sleep = o.sleep ?? (ms => new Promise<void>(r => setTimeout(r, ms)));
  const waits = o.waits ?? SHADOW_WAITS_MS;
  let err = '';
  for (let i = 0; i < waits.length; i++) {
    o.log(`nghỉ ${Math.round(waits[i] / 1000)}s cho qua hạn mức phút, rồi gọi bóng lần ${i + 1}/${waits.length}`);
    await sleep(waits[i]);
    try {
      return { rows: await o.shadow(), shadowError: null };
    } catch (e: any) {
      err = String(e?.message || e);
      o.log(`cảnh báo: bóng lần ${i + 1} lỗi (${err})`);
      if (/Daily API request limit/i.test(err)) break;   // hết hạn mức ngày: thử lại trong tối nay là vô ích
    }
  }
  if (!o.plain) throw new Error(`không lấy được bóng (${err}); KHÔNG lùi về 3 mô hình vì chạy với --can-bong`);
  o.log('chụp lại bằng 3 mô hình, không có bóng');
  await sleep(o.plainWait ?? PLAIN_WAIT_MS);
  return { rows: await o.plain(), shadowError: err };
}
