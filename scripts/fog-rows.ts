/**
 * fog-rows.ts - nhãn + bản chụp dùng chung cho đợt FOG (g6fce): fog-count.ts (đếm) và ab-fog.ts (chấm).
 * Luật ghép nhãn giống calibrate.ts: người đi > Facebook > vệ tinh; bản chụp phải trước 04:00 VN;
 * báo cáo có biển mây ban ngày vẫn tính, báo cáo "không" chỉ tính lúc rạng sáng.
 */
import { readdirSync, readFileSync } from 'fs';
import { MOUNTAIN_DB } from '../constants/mountains';
import { fbUsable } from './fb-auto';
import { satelliteTruth, snapshotBeforeDawn, dawnRank } from './truth-rules';

const DIR = 'data/observations';
export type Src = 'người đi' | 'facebook' | 'vệ tinh';
export interface FogRow { date: string; key: string; truth: boolean; src: Src; alt: number; snap: any; rank: number }
export const load = (f: string) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf-8'));
export const isSea = (r: { seaLevel: string }) => r.seaLevel === 'BELOW' || r.seaLevel === 'AT_EYE';

/** `until`: ngày cuối được tính (chốt mẫu). */
export function fogRows(until: string): { rows: FogRow[]; noSnap: number } {
  const files = readdirSync(DIR);
  const fc: Record<string, Record<string, any>> = {};
  for (const f of files.filter(f => f.endsWith('-forecast.json'))) {
    const j = load(f);
    if (snapshotBeforeDawn(j.date, j.snapshotAt)) fc[j.date] = Object.fromEntries(j.spots.map((s: any) => [s.key, s]));
  }
  const rows = new Map<string, FogRow>();
  let noSnap = 0;
  const alt = (k: string, snap: any) => snap.observerAlt ?? MOUNTAIN_DB[k].elevation;
  for (const f of files.filter(f => f.endsWith('-satellite.json'))) for (const o of load(f)) {
    const snap = fc[o.date]?.[o.key];
    if (!snap || !MOUNTAIN_DB[o.key] || o.date > until) continue;
    const t = satelliteTruth({ ...o, observerAlt: o.observerAlt ?? alt(o.key, snap) });
    if (t) rows.set(o.date + o.key, { date: o.date, key: o.key, truth: t === 'SEA', src: 'vệ tinh', alt: alt(o.key, snap), snap, rank: 0 });
  }
  const put = (r: any, src: Src) => {
    if (!r.spotKey || !MOUNTAIN_DB[r.spotKey] || r.seaLevel === 'UNKNOWN' || r.date > until) return;
    const rank = dawnRank(r.timeOfDay);
    if (rank === 0 && (src === 'facebook' || r.timeOfDay === 'NIGHT' || !isSea(r))) return;
    const snap = fc[r.date]?.[r.spotKey];
    if (!snap) { noSnap++; return; }
    const old = rows.get(r.date + r.spotKey);
    if (old && old.src === src && old.rank > rank) return;
    rows.set(r.date + r.spotKey, { date: r.date, key: r.spotKey, truth: isSea(r), src, alt: alt(r.spotKey, snap), snap, rank });
  };
  for (const r of load('fb-auto-reports.json')) if (fbUsable(r)) put(r, 'facebook');
  for (const r of load('field-reports.json')) put(r, 'người đi');
  return { rows: [...rows.values()].sort((a, b) => (a.date + a.key).localeCompare(b.date + b.key)), noSnap };
}
/** Khuyên đi theo engine gốc (không tính cờ cổng agy). Bản chụp trước 03/09 chưa có cột này: engine khi đó chỉ khuyên theo điểm >= 60. */
export const snapWorth = (s: any): boolean => (s.worthGoingBase ?? s.worthGoing ?? s.score >= 60) === true;
