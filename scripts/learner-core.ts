/**
 * learner-core.ts - lõi THUẦN của bản bóng học mỗi đêm `learner-v1` (phiếu g43df, 10/12/2026).
 * Luật đăng ký trước: NHAT-KY-HIEU-CHINH.md mục 10/12/2026. KHÔNG tham gia điểm/trạng thái/đáng đi.
 * Mọi số ở đây chốt trước khi chạy trên nhãn; đừng chỉnh theo kết quả (muốn đổi: learner-v2 + nhật ký dự đoán mới).
 */
export const LEARNER_VER = 'learner-v1';
export const RIDGE_LAMBDA = 1.0;
export const MIN_TRAIN = 30;
export const MIN_PER_CLASS = 5;
export const DECISION_TAU = 0.5;
export const READY_MIN_ROWS = 40;
export const READY_MIN_DAYS = 14;
export const READY_MIN_NEG = 8;
export const K3_MIN_SHARE = 0.9;
export const K5_PEIRCE_MARGIN = 0.1;
export const K6_MAX_FPR = 0.5;
export const BOOT_N = 2000;
export const BOOT_SEED = 20261210;
export const PROPOSE_SPAN_DAYS = 7;

export const FEATURE_NAMES = ['deltaH', 'agreement', 'score', 'fogShare', 'relief'] as const;

/** Dòng bản chụp của một điểm (chỉ các trường cần). */
export interface SnapSpot {
  key: string; score?: number; agreement?: number; deltaH?: number | null;
  observerAlt?: number | null; valleyElevation?: number | null;
  worthGoing?: boolean; perModel?: { status: string }[] | null;
}
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** 5 đặc trưng; null nếu thiếu trường (dòng bị bỏ, không gán 0). */
export function features(s: SnapSpot): number[] | null {
  const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (!num(s.deltaH) || !num(s.agreement) || !num(s.score) || !num(s.observerAlt) || !num(s.valleyElevation)) return null;
  if (!Array.isArray(s.perModel) || s.perModel.length === 0) return null;
  const fog = s.perModel.filter(m => m.status === 'FOG').length / s.perModel.length;
  return [clamp(s.deltaH, -1000, 1500) / 1000, s.agreement / 100, s.score / 100, fog, clamp(s.observerAlt - s.valleyElevation, 0, 2500) / 1000];
}

export interface Fit { w: number[]; mean: number[]; std: number[]; base: number; n: number; ok: boolean; reason?: string }
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Hồi quy logistic ridge (IRLS). y: 1 = CÓ biển mây. cols: chọn cột đặc trưng (B1 dùng riêng cột `score`). */
export function fitLogistic(X: number[][], y: number[], cols?: number[]): Fit {
  const n = y.length, pos = y.filter(v => v === 1).length, base = n ? pos / n : 0.5;
  const c = cols ?? X[0]?.map((_, i) => i) ?? [];
  const k = c.length;
  const empty: Fit = { w: new Array(k + 1).fill(0), mean: new Array(k).fill(0), std: new Array(k).fill(1), base, n, ok: false };
  if (n < MIN_TRAIN) return { ...empty, reason: `chưa đủ học: ${n} dòng < ${MIN_TRAIN}` };
  if (pos < MIN_PER_CLASS || n - pos < MIN_PER_CLASS) return { ...empty, reason: `chưa đủ học: lớp CÓ ${pos}, KHÔNG ${n - pos} (cần >= ${MIN_PER_CLASS} mỗi lớp)` };
  const mean = c.map(j => X.reduce((a, r) => a + r[j], 0) / n);
  const std = c.map((j, i) => { const v = Math.sqrt(X.reduce((a, r) => a + (r[j] - mean[i]) ** 2, 0) / n); return v > 1e-12 ? v : 1; });
  const Z = X.map(r => [1, ...c.map((j, i) => (r[j] - mean[i]) / std[i])]);
  const d = k + 1;
  let w = new Array(d).fill(0);
  for (let it = 0; it < 50; it++) {
    const g = new Array(d).fill(0);
    const H = Array.from({ length: d }, () => new Array(d).fill(0));
    for (let i = 0; i < n; i++) {
      const p = sigmoid(Z[i].reduce((a, v, j) => a + v * w[j], 0));
      const r = p * (1 - p) + 1e-9;
      for (let a = 0; a < d; a++) { g[a] += (p - y[i]) * Z[i][a]; for (let b = 0; b < d; b++) H[a][b] += r * Z[i][a] * Z[i][b]; }
    }
    for (let a = 1; a < d; a++) { g[a] += RIDGE_LAMBDA * w[a]; H[a][a] += RIDGE_LAMBDA; }   // hệ số chặn không phạt
    const step = solve(H, g);
    if (!step) return { ...empty, reason: 'ma trận suy biến' };
    w = w.map((v, j) => v - step[j]);
    if (Math.sqrt(step.reduce((a, v) => a + v * v, 0)) < 1e-8) break;
  }
  return { w, mean, std, base, n, ok: true };
}
/** Giải H x = g bằng khử Gauss có chọn trụ; null nếu suy biến. */
function solve(H: number[][], g: number[]): number[] | null {
  const d = g.length;
  const M = H.map((r, i) => [...r, g[i]]);
  for (let i = 0; i < d; i++) {
    let m = i;
    for (let r = i + 1; r < d; r++) if (Math.abs(M[r][i]) > Math.abs(M[m][i])) m = r;
    if (Math.abs(M[m][i]) < 1e-12) return null;
    [M[i], M[m]] = [M[m], M[i]];
    for (let r = i + 1; r < d; r++) { const f = M[r][i] / M[i][i]; for (let cc = i; cc <= d; cc++) M[r][cc] -= f * M[i][cc]; }
  }
  const x = new Array(d).fill(0);
  for (let i = d - 1; i >= 0; i--) { let s = M[i][d]; for (let j = i + 1; j < d; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}
/** Xác suất CÓ biển mây; chưa đủ học thì trả tỉ lệ nền của tập học. */
export function predictP(f: Fit, x: number[], cols?: number[]): number {
  if (!f.ok) return f.base;
  const c = cols ?? x.map((_, i) => i);
  return sigmoid(f.w[0] + c.reduce((a, j, i) => a + f.w[i + 1] * ((x[j] - f.mean[i]) / f.std[i]), 0));
}

export interface Labeled { date: string; key: string; truth: 'SEA' | 'NO_SEA'; src: 'người đi' | 'facebook'; x: number[]; worthGoing?: boolean }
export interface Pred { date: string; key: string; truth: 'SEA' | 'NO_SEA'; p: number; pEngine: number; pBase: number; worthGoing?: boolean }

/** Học trên MỌI nhãn có ngày < before (nghiêm ngặt) rồi đoán cho `rows`. Một nơi duy nhất học theo thời gian (test chặn rò rỉ). */
export function fitBefore(train: Labeled[], before: string) {
  const tr = train.filter(r => r.date < before);
  const y = tr.map(r => (r.truth === 'SEA' ? 1 : 0));
  return { main: fitLogistic(tr.map(r => r.x), y), eng: fitLogistic(tr.map(r => r.x), y, [2]), nTrain: tr.length, trainedThrough: tr.reduce((a, r) => (r.date > a ? r.date : a), '') };
}
export function predictRow(fits: ReturnType<typeof fitBefore>, x: number[]) {
  return { p: predictP(fits.main, x), pEngine: predictP(fits.eng, x, [2]), pBase: fits.main.base };
}

/** Hồi tố: mỗi ngày d học chỉ trên ngày < d. Trả dự đoán của mọi dòng ngày d. */
export function walkForward(all: Labeled[]): Pred[] {
  const out: Pred[] = [];
  for (const d of [...new Set(all.map(r => r.date))].sort()) {
    const fits = fitBefore(all, d);
    for (const r of all.filter(r => r.date === d)) out.push({ date: d, key: r.key, truth: r.truth, ...predictRow(fits, r.x), worthGoing: r.worthGoing });
  }
  return out;
}

export interface Metrics { n: number; days: number; neg: number; brier: number; brierBase: number; brierEng: number; recall: number; fpr: number; peirce: number; engRecall: number; engFpr: number; engPeirce: number; engN: number }
const y01 = (r: Pred) => (r.truth === 'SEA' ? 1 : 0);
export function brier(rows: Pred[], f: (r: Pred) => number) { return rows.length ? rows.reduce((a, r) => a + (f(r) - y01(r)) ** 2, 0) / rows.length : NaN; }
function conf(rows: Pred[], dec: (r: Pred) => boolean) {
  let tp = 0, fn = 0, fp = 0, tn = 0;
  for (const r of rows) { const d = dec(r); if (r.truth === 'SEA') d ? tp++ : fn++; else d ? fp++ : tn++; }
  const recall = tp + fn ? tp / (tp + fn) : NaN, fpr = fp + tn ? fp / (fp + tn) : NaN;
  return { recall, fpr, peirce: recall - fpr };
}
export function metrics(rows: Pred[]): Metrics {
  const c = conf(rows, r => r.p >= DECISION_TAU);
  const eRows = rows.filter(r => typeof r.worthGoing === 'boolean');
  const e = conf(eRows, r => r.worthGoing === true);
  return {
    n: rows.length, days: new Set(rows.map(r => r.date)).size, neg: rows.filter(r => r.truth === 'NO_SEA').length,
    brier: brier(rows, r => r.p), brierBase: brier(rows, r => r.pBase), brierEng: brier(rows, r => r.pEngine),
    recall: c.recall, fpr: c.fpr, peirce: c.peirce, engRecall: e.recall, engFpr: e.fpr, engPeirce: e.peirce, engN: eRows.length,
  };
}
/** Bộ sinh số giả ngẫu nhiên cố định (mulberry32): bootstrap tái lập được. */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Bootstrap theo NGÀY: tỉ lệ lần mà Brier(p) - Brier(B1) < 0. */
export function bootShare(rows: Pred[], n = BOOT_N, seed = BOOT_SEED): number {
  const byDay = new Map<string, Pred[]>();
  for (const r of rows) byDay.set(r.date, [...(byDay.get(r.date) ?? []), r]);
  const days = [...byDay.values()];
  if (!days.length) return NaN;
  const rand = rng(seed);
  let neg = 0;
  for (let i = 0; i < n; i++) {
    let s = 0, m = 0;
    for (let j = 0; j < days.length; j++) for (const r of days[Math.floor(rand() * days.length)]) { s += (r.p - y01(r)) ** 2 - (r.pEngine - y01(r)) ** 2; m++; }
    if (m && s / m < 0) neg++;
  }
  return neg / n;
}

export interface Verdict { ready: boolean; why: string; K: Record<string, 'DAT' | 'TRUOT' | 'CHUA_DU'>; allPass: boolean; bootShare: number | null }
/** Tiêu chí đăng ký trước. Chưa đủ điều kiện chấm thì KHÔNG kết luận đạt/trượt. */
export function evaluate(rows: Pred[]): { m: Metrics; v: Verdict } {
  const m = metrics(rows);
  const miss: string[] = [];
  if (m.n < READY_MIN_ROWS) miss.push(`${m.n}/${READY_MIN_ROWS} dòng`);
  if (m.days < READY_MIN_DAYS) miss.push(`${m.days}/${READY_MIN_DAYS} ngày`);
  if (m.neg < READY_MIN_NEG) miss.push(`${m.neg}/${READY_MIN_NEG} dòng KHÔNG`);
  if (miss.length) return { m, v: { ready: false, why: 'chưa đủ điều kiện chấm: ' + miss.join(', '), K: { K1: 'CHUA_DU', K2: 'CHUA_DU', K3: 'CHUA_DU', K4: 'CHUA_DU', K5: 'CHUA_DU', K6: 'CHUA_DU' }, allPass: false, bootShare: null } };
  const share = bootShare(rows);
  const ok = (b: boolean) => (b ? 'DAT' : 'TRUOT') as 'DAT' | 'TRUOT';
  const K = {
    K1: ok(m.brier < m.brierBase), K2: ok(m.brier < m.brierEng), K3: ok(share >= K3_MIN_SHARE),
    K4: m.engN > 0 ? ok(m.recall >= m.engRecall) : ('CHUA_DU' as const),
    K5: m.engN > 0 ? ok(m.peirce >= m.engPeirce + K5_PEIRCE_MARGIN) : ('CHUA_DU' as const),
    K6: ok(m.fpr <= K6_MAX_FPR),
  };
  const allPass = Object.values(K).every(v => v === 'DAT');
  return { m, v: { ready: true, why: 'đủ điều kiện chấm', K, allPass, bootShare: share } };
}

export interface StreakState { start: string | null; last: string | null }
/** Chuỗi đạt liên tiếp: một lần chưa đủ/trượt thì về 0. Đề xuất khi chuỗi kéo dài >= PROPOSE_SPAN_DAYS. */
export function updateStreak(prev: StreakState, today: string, v: Verdict): { state: StreakState; propose: boolean } {
  if (!v.ready || !v.allPass) return { state: { start: null, last: null }, propose: false };
  const start = prev.start ?? today;
  const span = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000;
  return { state: { start, last: today }, propose: span >= PROPOSE_SPAN_DAYS };
}
