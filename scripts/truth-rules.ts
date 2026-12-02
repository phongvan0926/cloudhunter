/**
 * truth-rules.ts - luật gán sự thật và số đo dùng trong calibrate.ts (g65c8, 03/12/2026, đăng ký trước trong NHAT-KY-HIEU-CHINH.md).
 * Hàm thuần để test được. Cổng bóng agy (score-agy-gate.ts) cố ý GIỮ luật cũ theo đăng ký của nó.
 */
export type Truth = 'SEA' | 'NO_SEA';

/** Bản chụp chỉ được chấm ngày D khi chụp trước 04:00 giờ VN ngày D. Thiếu giờ chụp thì không chấm. */
export function snapshotBeforeDawn(date: string, snapshotAt: string | undefined): boolean {
  const t = Date.parse(snapshotAt ?? '');
  return Number.isFinite(t) && t < Date.parse(`${date}T04:00:00+07:00`);
}
/** Chụp từ 01:00 VN ngày D trở đi (vẫn chấm, chỉ đếm riêng). */
export function snapshotShortLead(date: string, snapshotAt: string): boolean {
  return snapshotBeforeDawn(date, snapshotAt) && Date.parse(snapshotAt) >= Date.parse(`${date}T01:00:00+07:00`);
}

/** Luật vệ tinh CŨ: giữ cho các giả thuyết đã đăng ký trước. null = không nhìn được. */
export function satelliteTruthLegacy(o: { verdict: string }): Truth | null {
  if (o.verdict === 'BLOCKED_ABOVE' || o.verdict === 'NO_DATA') return null;
  return o.verdict === 'SEA_CONFIRMED' || o.verdict === 'SEA_MARGINAL' ? 'SEA' : 'NO_SEA';
}
/** Luật vệ tinh cho bảng chính và chẩn đoán: BLOCKED_HIGH loại; SEA_MARGINAL chỉ là CÓ khi đỉnh mây không cao hơn chỗ đứng. */
export function satelliteTruth(o: { verdict: string; cloudTopMedian_m?: number | null; observerAlt?: number | null }): Truth | null {
  if (o.verdict === 'BLOCKED_HIGH') return null;
  if (o.verdict === 'SEA_MARGINAL') {
    return typeof o.cloudTopMedian_m === 'number' && typeof o.observerAlt === 'number' && o.cloudTopMedian_m <= o.observerAlt ? 'SEA' : null;
  }
  return satelliteTruthLegacy(o);
}
/** Vệ tinh chỉ vào bảng chính ở điểm đứng từ mốc này trở lên. */
export const SAT_MAIN_MIN_ALT = 2400;

/** Báo cáo trùng điểm+ngày: bản rạng sáng thắng bản ngoài rạng sáng; cùng hạng thì bản đọc sau thắng. */
export const dawnRank = (timeOfDay: string | undefined | null): number => (!timeOfDay || timeOfDay === 'DAWN' ? 1 : 0);

export interface Stats { n: number; tp: number; fp: number; fn: number; tn: number; acc: number; recall: number; precision: number; baseRate: number; balanced: number; peirce: number; days: number; seaDays: number }
export function stats<R extends { date: string; truth: Truth }>(set: R[], pred: (r: R) => boolean): Stats {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const r of set) {
    const p = pred(r);
    if (r.truth === 'SEA') p ? tp++ : fn++;
    else p ? fp++ : tn++;
  }
  const recall = tp + fn ? tp / (tp + fn) : NaN;
  const spec = tn + fp ? tn / (tn + fp) : NaN;
  return {
    n: set.length, tp, fp, fn, tn, recall,
    acc: set.length ? (tp + tn) / set.length : NaN,
    precision: tp + fp ? tp / (tp + fp) : NaN,
    baseRate: set.length ? (tp + fn) / set.length : NaN,
    balanced: (recall + spec) / 2,
    peirce: recall + spec - 1,
    days: new Set(set.map(r => r.date)).size,
    seaDays: new Set(set.filter(r => r.truth === 'SEA').map(r => r.date)).size,
  };
}
