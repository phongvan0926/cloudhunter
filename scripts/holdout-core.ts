/**
 * holdout-core.ts - so luật "đáng đi" cũ và luật U trên cùng tập ngày để riêng (phiếu gc154).
 * Định nghĩa và tiêu chí chốt trước trong NHAT-KY-HIEU-CHINH.md (26/12/2026). Hàm thuần, tất định, 0 gọi mạng.
 */
import type { Truth } from './truth-rules';

export interface Label { date: string; key: string; truth: Truth; src: 'người đi' | 'facebook' }
export interface Fc {
  date: string; key: string; name: string; observerAlt: number; status: string; deltaH: number | null;
  tops: (number | null)[]; old: boolean; neu: boolean;
}
export type Rule = 'old' | 'neu';

export interface Counts { co: number; khong: number; bat: number; sot: number; nham: number; dungKhong: number; nen: number | null; honNen: number | null }

const id = (date: string, key: string) => `${date}|${key}`;

/** Đếm một luật trên tập nhãn; `weight(ngày)` để bootstrap theo ngày (mặc định mọi ngày 1 lần). */
export function count(fcs: Fc[], labels: Label[], rule: Rule, weight: (date: string) => number = () => 1): Counts {
  const byId = new Map(fcs.map(f => [id(f.date, f.key), f]));
  const pos = new Set(labels.filter(l => l.truth === 'SEA').map(l => id(l.date, l.key)));
  let co = 0, khong = 0, bat = 0, nham = 0;
  const coBySpot = new Map<string, number>();
  for (const l of labels) {
    const f = byId.get(id(l.date, l.key)); if (!f) continue;
    const w = weight(l.date); if (!w) continue;
    if (l.truth === 'SEA') { co += w; if (f[rule]) bat += w; coBySpot.set(l.key, (coBySpot.get(l.key) ?? 0) + w); }
    else { khong += w; if (f[rule]) nham += w; }
  }
  // Nền: tần suất khuyên đi ở cùng điểm vào những ngày không có nhãn CÓ, gộp theo số ca CÓ của từng điểm.
  const bg = new Map<string, { n: number; yes: number }>();
  for (const f of fcs) {
    if (!coBySpot.has(f.key) || pos.has(id(f.date, f.key))) continue;
    const w = weight(f.date); if (!w) continue;
    const b = bg.get(f.key) ?? { n: 0, yes: 0 }; b.n += w; if (f[rule]) b.yes += w; bg.set(f.key, b);
  }
  let nenSum = 0, nenW = 0;
  for (const [k, n] of coBySpot) { const b = bg.get(k); if (b && b.n) { nenSum += n * b.yes / b.n; nenW += n; } }
  const nen = nenW ? nenSum / nenW : null;
  return { co, khong, bat, sot: co - bat, nham, dungKhong: khong - nham, nen, honNen: nen === null || !co ? null : bat / co - nen };
}

export function rng(seed: number) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export interface Range { lo: number; hi: number }
/** Khoảng 90% của hiệu (mới - cũ), rút lại NGÀY có hoàn lại. */
export function bootstrapDiff(fcs: Fc[], labels: Label[], n = 2000, seed = 154): { bat: Range; honNen: Range } {
  const days = [...new Set(fcs.map(f => f.date))].sort();
  const r = rng(seed), a: number[] = [], b: number[] = [];
  for (let i = 0; i < n; i++) {
    const w = new Map<string, number>();
    for (let j = 0; j < days.length; j++) { const d = days[Math.floor(r() * days.length)]; w.set(d, (w.get(d) ?? 0) + 1); }
    const wt = (d: string) => w.get(d) ?? 0;
    const o = count(fcs, labels, 'old', wt), u = count(fcs, labels, 'neu', wt);
    if (o.co) a.push((u.bat - o.bat) / o.co);
    if (o.honNen !== null && u.honNen !== null) b.push(u.honNen - o.honNen);
  }
  const q = (x: number[]): Range => { x.sort((p, s) => p - s); return { lo: x[Math.floor(0.05 * x.length)], hi: x[Math.ceil(0.95 * x.length) - 1] }; };
  return { bat: q(a), honNen: q(b) };
}

export interface Criterion { id: string; text: string; ok: boolean; detail: string }
export function judge(fcs: Fc[], labels: Label[], boot: { bat: Range; honNen: Range }, mid: string): Criterion[] {
  const pick = (f: (d: string, k: string) => boolean) => [fcs.filter(x => f(x.date, x.key)), labels.filter(x => f(x.date, x.key))] as const;
  const c = (p: readonly [Fc[], Label[]]) => ({ o: count(p[0], p[1], 'old'), u: count(p[0], p[1], 'neu') });
  const all = c([fcs, labels]), fan = c(pick((_, k) => k === 'FANSIPAN'));
  const h = [c(pick(d => d <= mid)), c(pick(d => d > mid))].map(x => x.o.honNen === null || x.u.honNen === null ? null : x.u.honNen - x.o.honNen);
  const f2 = (x: number | null) => x === null ? 'không đo được' : x.toFixed(2);
  return [
    { id: 'T1', text: 'Bắt được nhiều ngày có biển mây hơn, chắc chắn hơn mức may rủi', ok: boot.bat.lo > 0, detail: `cũ ${all.o.bat}/${all.o.co}, mới ${all.u.bat}/${all.u.co}, khoảng 90% của hiệu ${f2(boot.bat.lo)} đến ${f2(boot.bat.hi)}` },
    { id: 'T2', text: 'Phân biệt ngày có với ngày thường tốt hơn', ok: boot.honNen.lo > 0, detail: `hơn nền cũ ${f2(all.o.honNen)}, mới ${f2(all.u.honNen)}, khoảng 90% của hiệu ${f2(boot.honNen.lo)} đến ${f2(boot.honNen.hi)}` },
    { id: 'T3', text: 'Không báo nhầm nhiều hơn', ok: all.u.nham <= all.o.nham, detail: `cũ ${all.o.nham}/${all.o.khong}, mới ${all.u.nham}/${all.u.khong}` },
    { id: 'T4', text: 'Fansipan không xấu đi', ok: fan.u.bat >= fan.o.bat && fan.u.nham <= fan.o.nham, detail: `bắt cũ ${fan.o.bat}, mới ${fan.u.bat} trên ${fan.o.co}; nhầm cũ ${fan.o.nham}, mới ${fan.u.nham} trên ${fan.o.khong}` },
    { id: 'T5', text: 'Hơn ở cả hai nửa tháng', ok: h.every(x => x !== null && x >= 0), detail: h.map(f2).join(' và ') },
  ];
}
