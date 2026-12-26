/**
 * holdout-compare.ts - chấm luật cũ và luật U trên ngày để riêng, sinh dữ liệu cho trang "Độ chính xác" trong app.
 *   npx vite-node scripts/holdout-compare.ts              # nhãn đã đóng băng: chạy lại luôn ra cùng số
 *   npx vite-node scripts/holdout-compare.ts --chi-hoc    # chỉ phần học
 *   npx vite-node scripts/holdout-compare.ts --dong-bang  # (một lần) chép nhãn hiện có thành bản đóng băng
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import { MOUNTAIN_DB } from '../constants/mountains';
import { isWorthGoing } from '../services/cloudScoreEngine';
import { topVote, TOP_VOTE_MODELS } from '../services/worthRule';
import { fbUsable } from './fb-auto';
import { bootstrapDiff, count, judge, type Fc, type Label } from './holdout-core';
import { dawnRank, satelliteTruth, snapshotBeforeDawn, SAT_MAIN_MIN_ALT } from './truth-rules';

const DIR = 'data/observations', FROZEN = 'data/holdout/gc154-labels.json', OUT = 'public/accuracy/compare-v1.json';
const LEARN = ['2026-10-01', '2026-11-30'], HOLD = ['2026-12-01', '2026-12-26'], MID = '2026-12-13';
const read = (f: string) => JSON.parse(readFileSync(f, 'utf-8'));
const within = (d: string, [a, b]: string[]) => d >= a && d <= b;

export function loadForecasts(): Fc[] {
  const out: Fc[] = [];
  for (const f of readdirSync(DIR).filter(f => f.endsWith('-forecast.json')).sort()) {
    const j = read(`${DIR}/${f}`);
    if (!within(j.date, [LEARN[0], HOLD[1]]) || !snapshotBeforeDawn(j.date, j.snapshotAt)) continue;
    for (const s of j.spots) {
      if (s.error || !s.perModel) continue;
      out.push({ date: j.date, key: s.key, name: s.name, observerAlt: s.observerAlt, status: s.status, deltaH: s.deltaH ?? null,
        tops: TOP_VOTE_MODELS.map(m => s.perModel.find((x: any) => x.model === m)?.cloudTop ?? null),
        old: isWorthGoing({ status: s.status, agreement: s.agreement, deltaH: s.deltaH }), neu: topVote(s).ok });
      const stored = s.worthGoingBase ?? s.worthGoing;
      if (stored !== undefined && stored !== out[out.length - 1].old) throw new Error(`luật cũ tính lại khác bản chụp: ${j.date} ${s.key}`);
    }
  }
  return out;
}

/** Nhãn theo đúng luật calibrate.ts: người đi đè Facebook, bản rạng sáng thắng. */
export function loadLiveLabels(): Label[] {
  const m = new Map<string, Label & { rank: number }>();
  const sea = (r: any) => r.seaLevel === 'BELOW' || r.seaLevel === 'AT_EYE';
  for (const r of read(`${DIR}/fb-auto-reports.json`)) {
    if (!fbUsable(r) || (r.timeOfDay && r.timeOfDay !== 'DAWN')) continue;
    m.set(`${r.date}|${r.spotKey}`, { date: r.date, key: r.spotKey, truth: sea(r) ? 'SEA' : 'NO_SEA', src: 'facebook', rank: -1 });
  }
  for (const r of read(`${DIR}/field-reports.json`)) {
    const key = r.spotKey; if (!key || !MOUNTAIN_DB[key]) continue;
    if (r.timeOfDay && r.timeOfDay !== 'DAWN' && !(sea(r) && r.timeOfDay !== 'NIGHT')) continue;
    const rank = dawnRank(r.timeOfDay), prev = m.get(`${r.date}|${key}`);
    if (!prev || rank >= prev.rank) m.set(`${r.date}|${key}`, { date: r.date, key, truth: sea(r) ? 'SEA' : 'NO_SEA', src: 'người đi', rank });
  }
  return [...m.values()].filter(l => within(l.date, [LEARN[0], HOLD[1]])).map(({ rank: _r, ...l }) => l)
    .sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}

function satCounts(fcs: Fc[], labels: Label[]) {
  const human = new Set(labels.map(l => `${l.date}|${l.key}`)), by = new Map(fcs.map(f => [`${f.date}|${f.key}`, f]));
  const r = { co: 0, khong: 0, old: { bat: 0, nham: 0 }, neu: { bat: 0, nham: 0 } };
  for (const f of readdirSync(DIR).filter(f => f.endsWith('-satellite.json') && within(f.slice(0, 10), HOLD))) for (const o of read(`${DIR}/${f}`)) {
    const p = by.get(`${o.date}|${o.key}`); if (!p || p.observerAlt < SAT_MAIN_MIN_ALT || human.has(`${o.date}|${o.key}`)) continue;
    const t = satelliteTruth({ ...o, observerAlt: o.observerAlt ?? p.observerAlt }); if (!t) continue;
    if (t === 'SEA') { r.co++; if (p.old) r.old.bat++; if (p.neu) r.neu.bat++; } else { r.khong++; if (p.old) r.old.nham++; if (p.neu) r.neu.nham++; }
  }
  return r;
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--dong-bang')) {
    if (existsSync(FROZEN)) throw new Error('đã đóng băng rồi, không ghi đè');
    mkdirSync('data/holdout', { recursive: true });
    writeFileSync(FROZEN, JSON.stringify(loadLiveLabels(), null, 0).replace(/},/g, '},\n') + '\n');
  }
  const fcs = loadForecasts(), labels: Label[] = existsSync(FROZEN) ? read(FROZEN) : loadLiveLabels();
  const block = (span: string[]) => {
    const F = fcs.filter(f => within(f.date, span)), has = new Set(F.map(f => `${f.date}|${f.key}`));
    const L = labels.filter(l => has.has(`${l.date}|${l.key}`));
    const spots = [...new Set(L.map(l => l.key))].map(key => {
      const f = F.filter(x => x.key === key), l = L.filter(x => x.key === key);
      return { key, name: f[0].name, observerAlt: f[0].observerAlt, soNgay: l.length, ngayDuBao: f.length, cu: count(f, l, 'old'), moi: count(f, l, 'neu') };
    }).sort((a, b) => b.soNgay - a.soNgay || a.key.localeCompare(b.key));
    const by = new Map(F.map(f => [`${f.date}|${f.key}`, f]));
    const doi = L.map(l => ({ l, f: by.get(`${l.date}|${l.key}`)! })).filter(x => x.f.old !== x.f.neu)
      .map(({ l, f }) => ({ date: l.date, key: l.key, truth: l.truth, src: l.src, status: f.status, deltaH: f.deltaH, observerAlt: f.observerAlt, tops: f.tops, cu: f.old, moi: f.neu }));
    return { tu: span[0], den: span[1], soNgay: new Set(F.map(f => f.date)).size, ngayCoNhan: new Set(L.map(l => l.date)).size, nhan: L.length,
      nguoiDi: L.filter(l => l.src === 'người đi').length, facebook: L.filter(l => l.src === 'facebook').length,
      tanSuatKhuyenDi: { cu: F.filter(f => f.old).length / F.length, moi: F.filter(f => f.neu).length / F.length },
      cu: count(F, L, 'old'), moi: count(F, L, 'neu'), khoang90: bootstrapDiff(F, L), spots, doi, F, L };
  };
  const show = (t: string, b: ReturnType<typeof block>) => {
    console.log(`\n== ${t} ${b.tu}..${b.den}: ${b.nhan} nhãn / ${b.ngayCoNhan} ngày, khuyên đi cũ ${(b.tanSuatKhuyenDi.cu * 100).toFixed(1)}% mới ${(b.tanSuatKhuyenDi.moi * 100).toFixed(1)}%`);
    console.log('cũ ', JSON.stringify(b.cu)); console.log('mới', JSON.stringify(b.moi)); console.log('khoảng 90% của hiệu', JSON.stringify(b.khoang90));
    for (const s of b.spots.filter(s => s.soNgay >= 3)) console.log(`  ${s.key.padEnd(26)} có ${s.cu.co} không ${s.cu.khong} | bắt ${s.cu.bat} -> ${s.moi.bat} | nhầm ${s.cu.nham} -> ${s.moi.nham} | nền ${s.cu.nen?.toFixed(2)} -> ${s.moi.nen?.toFixed(2)}`);
    console.log(`  ca đổi: ${b.doi.length}`); for (const d of b.doi) console.log(`   ${d.date} ${d.key} ${d.truth} ${d.src}: ${d.cu ? 'đi' : 'không'} -> ${d.moi ? 'đi' : 'không'} (${d.status}, ΔH ${d.deltaH}, đứng ${d.observerAlt}, mặt mây ${d.tops.join('/')})`);
  };
  const hoc = block(LEARN); show('HỌC', hoc);
  if (args.includes('--chi-hoc')) return;
  const rieng = block(HOLD); show('ĐỂ RIÊNG', rieng);
  const tieuChi = judge(rieng.F, rieng.L, rieng.khoang90, MID), dat = tieuChi.every(t => t.ok), sat = satCounts(fcs, labels);
  console.log(); for (const t of tieuChi) console.log(`${t.id} ${t.ok ? 'ĐẠT ' : 'TRƯỢT'} ${t.text}: ${t.detail}`);
  console.log('vệ tinh (tham khảo)', JSON.stringify(sat)); console.log(dat ? '=> đạt hết' : '=> KHÔNG đạt hết');
  const strip = ({ F: _f, L: _l, ...b }: ReturnType<typeof block>) => b;
  mkdirSync('public/accuracy', { recursive: true });
  writeFileSync(OUT, JSON.stringify({ phieu: 'gc154', hoc: strip(hoc), rieng: strip(rieng), tieuChi, dat, veTinh: sat }, null, 1) + '\n');
  console.log('đã ghi ' + OUT);
}
if (!process.env.VITEST) main();
