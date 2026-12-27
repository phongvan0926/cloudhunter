/**
 * import-web-discover.ts — nhập nhãn NGUỒN BÓNG WEB_DISCOVER (YouTube, báo, Threads, TikTok, Instagram; bộ thu ngoài repo
 * `ngoai_fb.py`, phiếu g521f) vào `data/observations/web-discover-reports.json`. Luật dùng: NHAT-KY-HIEU-CHINH.md 27/12/2026.
 * Cổng lọc giống hệt FB_DISCOVER (cùng hàm `cong()` ở bộ thu). calibrate.ts in riêng, KHÔNG trộn vào số chính.
 * Khác nguồn Facebook: giữ đường dẫn bài công khai (đã bỏ tên tài khoản), không chép chữ của người đăng.
 *
 * Chạy: npx vite-node scripts/import-web-discover.ts <đường-dẫn-nhan-ngoai-fb.json>   (tools/nguon-local.sh gọi mỗi lượt)
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fbUsable } from './fb-auto';
import { toDiscoverRecord } from './fb-discover';

export const WEB_SOURCES = ['youtube', 'bao', 'threads', 'tiktok', 'instagram'];

/** Đổi một nhãn gộp của bộ thu thành bản ghi kho. Thuần, có test. */
export function toWebRecord(r: any) {
  const base = toDiscoverRecord(r);
  return {
    ...base,
    id: `${r.date}-${r.spotKey}-web`,
    source: 'WEB_DISCOVER',
    evidence: base.evidence.map(({ text: _bo, ...e }: any, i: number) => {
      const { nguon, url } = r.bang_chung[i];
      if (!WEB_SOURCES.includes(nguon)) throw new Error(`nguồn lạ: ${nguon}`);
      const u = new URL(url);
      if (/facebook\.com$/.test(u.hostname) || /\/@[\w.]/.test(u.pathname)) throw new Error(`đường dẫn lộ tài khoản: ${nguon}`);
      return { ...e, site: nguon, url };
    }),
  };
}

function main() {
  const SRC = process.argv[2] || '';
  const OUT = 'data/observations/web-discover-reports.json';
  if (!SRC || !existsSync(SRC)) throw new Error(`Không thấy nhãn ngoài Facebook: ${SRC || '(chưa cho đường dẫn)'}`);
  const src = JSON.parse(readFileSync(SRC, 'utf-8'));
  if (!Array.isArray(src)) throw new Error(`${SRC} sai dạng (không phải mảng).`);
  if (src.length === 0) throw new Error(`${SRC} rỗng — không ghi đè kho bằng 0 nhãn (đọc hụt khác "không có").`);
  const out = src.map(toWebRecord);
  writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log(`Đã ghi ${out.length} nhãn WEB_DISCOVER → ${OUT} (đủ tin: ${out.filter(fbUsable).length}). Nguồn BÓNG: calibrate in riêng.`);
}

if (!process.env.VITEST) main();
