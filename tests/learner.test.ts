import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { spawnSync } from 'child_process';
import { fitLogistic, predictP, fitBefore, walkForward, evaluate, updateStreak, features, rng, type Labeled, type Pred } from '../scripts/learner-core';

const mk = (date: string, i: number, sea: boolean): Labeled => {
  const s = sea ? 1 : -1;
  return { date, key: 'K' + i, truth: sea ? 'SEA' : 'NO_SEA', src: 'người đi', x: [0.3 * s + (i % 3) * 0.01, 0.5, 0.5 + 0.2 * s, 0, 0.5], worthGoing: sea };
};
const day = (n: number) => `2026-11-${String(n).padStart(2, '0')}`;
const data = (): Labeled[] => Array.from({ length: 20 }, (_, d) => [mk(day(d + 1), d * 2, d % 3 !== 0), mk(day(d + 1), d * 2 + 1, d % 2 === 0)]).flat();

describe('learner-v1', () => {
  it('chưa đủ mẫu thì trả tỉ lệ nền, không học', () => {
    const f = fitLogistic([[1, 0, 0, 0, 0]], [1]);
    expect(f.ok).toBe(false);
    expect(predictP(f, [1, 0, 0, 0, 0])).toBe(1);
  });
  it('học được tín hiệu rõ', () => {
    const d = data(), f = fitLogistic(d.map(r => r.x), d.map(r => (r.truth === 'SEA' ? 1 : 0)));
    expect(f.ok).toBe(true);
    expect(predictP(f, mk('x', 1, true).x)).toBeGreaterThan(0.7);
    expect(predictP(f, mk('x', 2, false).x)).toBeLessThan(0.3);
  });
  it('KHÔNG rò rỉ tương lai: nhãn ngày >= before không ảnh hưởng', () => {
    const d = data(), a = fitBefore(d, day(18));
    const flipped = d.map(r => (r.date >= day(18) ? { ...r, truth: r.truth === 'SEA' ? 'NO_SEA' as const : 'SEA' as const } : r));
    const b = fitBefore(flipped, day(18));
    expect(b.main.w).toEqual(a.main.w);
    expect(a.trainedThrough < day(18)).toBe(true);
    // đột biến: học trên cả ngày d thì phải khác
    expect(fitBefore(flipped, day(19)).main.w).not.toEqual(a.main.w);
  });
  it('walkForward: dự đoán ngày d không đổi khi đổi nhãn ngày >= d', () => {
    const d = data(), a = walkForward(d);
    const flipped = d.map(r => (r.date >= day(15) ? { ...r, truth: r.truth === 'SEA' ? 'NO_SEA' as const : 'SEA' as const } : r));
    const b = walkForward(flipped);
    const pick = (ps: Pred[]) => ps.filter(p => p.date === day(15)).map(p => p.p);
    expect(pick(b)).toEqual(pick(a));
  });
  it('chưa đủ điều kiện chấm thì không kết luận đạt/trượt', () => {
    const ev = evaluate(walkForward(data()).slice(0, 10));
    expect(ev.v.ready).toBe(false);
    expect(Object.values(ev.v.K).every(v => v === 'CHUA_DU')).toBe(true);
  });
  it('mô hình hoàn hảo đạt K1-K3, mô hình tệ trượt', () => {
    const rows: Pred[] = Array.from({ length: 60 }, (_, i) => { const sea = i % 3 !== 0; return { date: day((i % 20) + 1), key: 'k' + i, truth: sea ? 'SEA' : 'NO_SEA', p: sea ? 0.9 : 0.1, pEngine: 0.6, pBase: 0.67, worthGoing: false }; });
    const good = evaluate(rows);
    expect(good.v.ready).toBe(true);
    expect(good.v.K.K1).toBe('DAT'); expect(good.v.K.K2).toBe('DAT'); expect(good.v.K.K5).toBe('DAT');
    const bad = evaluate(rows.map(r => ({ ...r, p: 1 - r.p })));
    expect(bad.v.K.K1).toBe('TRUOT'); expect(bad.v.allPass).toBe(false);
  });
  it('chuỗi đạt: đề xuất sau >= 7 ngày, một lần trượt thì về 0', () => {
    const pass = { ready: true, allPass: true } as any, fail = { ready: true, allPass: false } as any;
    let s = updateStreak({ start: null, last: null }, '2026-12-20', pass);
    expect(s.propose).toBe(false);
    s = updateStreak(s.state, '2026-12-27', pass);
    expect(s.propose).toBe(true);
    s = updateStreak(s.state, '2026-12-28', fail);
    expect(s.state.start).toBeNull(); expect(s.propose).toBe(false);
  });
  it('thiếu trường thì bỏ dòng, không gán 0', () => {
    expect(features({ key: 'a', score: 50, agreement: 80, deltaH: null, observerAlt: 1, valleyElevation: 0, perModel: [{ status: 'FOG' }] })).toBeNull();
    expect(features({ key: 'a', score: 50, agreement: 80, deltaH: 100, observerAlt: 1000, valleyElevation: 0, perModel: [] })).toBeNull();
  });
  it('bootstrap tái lập được', () => { const a = rng(1), b = rng(1); expect(a()).toBe(b()); });
});

describe('learner-loop (kho tạm)', () => {
  it('chỉ NỐI nhật ký, không đổi dòng cũ, không đụng kho nhãn; kho rỗng = LỖI ĐO', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'lrn-'));
    try {
      const obs = join(tmp, 'obs'), out = join(tmp, 'out'); mkdirSync(obs);
      writeFileSync(join(obs, 'fb-auto-reports.json'), '[]'); writeFileSync(join(obs, 'field-reports.json'), '[]');
      const run = () => spawnSync('npx', ['vite-node', 'scripts/learner-loop.ts', '--obs', obs, '--out', out, '--hom-nay', '2026-11-20', '--fit-at', '2026-11-20T16:40:00Z'], { encoding: 'utf8', env: { ...process.env, VITEST: '' } });
      expect(run().status).toBe(1);
      const spot = (key: string, sea: number) => ({ key, score: 50 + sea * 20, agreement: 80, deltaH: 300 * sea, observerAlt: 2000, valleyElevation: 1000, worthGoing: sea > 0, perModel: [{ status: 'SEA' }, { status: 'CLEAR' }] });
      const reports: any[] = [];
      for (let d = 1; d <= 20; d++) {
        const date = day(d);
        writeFileSync(join(obs, `${date}-forecast.json`), JSON.stringify({ date, snapshotAt: `${date}T00:30:00+07:00`, spots: [spot('A', d % 2 ? 1 : -1), spot('B', d % 3 ? 1 : -1)] }));
        reports.push({ spotKey: 'A', date, seaLevel: d % 2 ? 'BELOW' : 'NONE', timeOfDay: 'DAWN' }, { spotKey: 'B', date, seaLevel: d % 3 ? 'BELOW' : 'NONE', timeOfDay: 'DAWN' });
      }
      writeFileSync(join(obs, 'field-reports.json'), JSON.stringify(reports));
      const date21 = day(21);
      writeFileSync(join(obs, `${date21}-forecast.json`), JSON.stringify({ date: date21, snapshotAt: `${date21}T00:30:00+07:00`, spots: [spot('A', 1), spot('B', 1)] }));
      const before = readFileSync(join(obs, 'field-reports.json'), 'utf8');
      expect(run().status).toBe(0);
      const l1 = readFileSync(join(out, 'predictions.jsonl'), 'utf8');
      expect(l1.trim().split('\n').length).toBe(2);
      expect(run().status).toBe(0);
      expect(readFileSync(join(out, 'predictions.jsonl'), 'utf8')).toBe(l1);
      expect(readFileSync(join(obs, 'field-reports.json'), 'utf8')).toBe(before);
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  }, 60000);
});
