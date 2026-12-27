/**
 * import-fb-discover.ts — nhập nhãn NGUỒN BÓNG FB_DISCOVER (bài FB tìm qua Google ở mọi nơi, bộ thu khám phá ngoài repo,
 * phiếu g148e 30/11/2026) vào `data/observations/fb-discover-reports.json`. Luật dùng: NHAT-KY-HIEU-CHINH.md 30/11.
 *
 * Chỉ nhập NHÃN: không ảnh, không tên người đăng, không đường dẫn bài (repo public).
 * Lọc bài bán hàng/ảnh không ngày đã làm ở bộ thu (cổng bằng code `cong()`); ở đây chỉ đổi dạng.
 * calibrate.ts in riêng nguồn này, KHÔNG trộn vào số chính.
 *
 * Chạy: npx vite-node scripts/import-fb-discover.ts <đường-dẫn-nhan-kham-pha.json>   (hoặc biến CH_FB_DISCOVER)
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fbUsable } from './fb-auto';
import { toDiscoverRecord } from './fb-discover';

export { toDiscoverRecord };

function main() {
  const SRC = process.argv[2] || process.env.CH_FB_DISCOVER || '';
  const OUT = 'data/observations/fb-discover-reports.json';
  if (!SRC) throw new Error('Cần đường dẫn nhan-kham-pha.json (tham số hoặc CH_FB_DISCOVER).');
  if (!existsSync(SRC)) throw new Error(`Không thấy ${SRC} — bộ thu chưa chạy, hoặc đang ở máy khác.`);
  const src = JSON.parse(readFileSync(SRC, 'utf-8'));
  if (!Array.isArray(src)) throw new Error(`${SRC} sai dạng (không phải mảng).`);
  if (src.length === 0) throw new Error(`${SRC} rỗng — không ghi đè kho bằng 0 nhãn (đọc hụt khác "không có").`);
  const out = src.map(toDiscoverRecord);
  writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log(`Đã ghi ${out.length} nhãn FB_DISCOVER → ${OUT} (đủ tin: ${out.filter(fbUsable).length}, `
    + `cần người xem: ${out.filter((o: any) => o.needsReview).length}). Nguồn BÓNG: calibrate in riêng.`);
}

if (!process.env.VITEST) main();
