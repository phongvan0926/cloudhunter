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
