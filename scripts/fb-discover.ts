/** Luật nguồn bóng FB_DISCOVER (import-fb-discover.ts ghi, calibrate.ts đọc). Chốt trước 30/11/2026,
 *  NHAT-KY-HIEU-CHINH.md mục 30/11 (phiếu g148e). Đừng chỉnh các số này theo kết quả chấm. */
import { fbUsable } from './fb-auto';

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
