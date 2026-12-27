/** Trang so sánh cũ/mới và phép đo ngày để riêng (gc154). */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { topVote } from '../services/worthRule';
import { bootstrapDiff, count, judge, type Fc, type Label } from '../scripts/holdout-core';
import { loadForecasts } from '../scripts/holdout-compare';
import { AccuracyView, rightOf, type CompareFile } from '../components/AccuracyCompare';

const pm = (...t: (number | null)[]) => ['gfs_seamless', 'icon_seamless', 'ukmo_seamless'].map((model, i) => ({ model, cloudTop: t[i] }));

describe('luật U (topVote)', () => {
  it('đứng thấp cần 2 mô hình, từ 2.200 m cần cả 3', () => {
    expect(topVote({ status: 'FOG', observerAlt: 2199, perModel: pm(1500, 1500, 2500) }).ok).toBe(true);
    expect(topVote({ status: 'FOG', observerAlt: 2200, perModel: pm(1500, 1500, 2500) }).ok).toBe(false);
  });
  it('đúng 100 m chưa đủ, thiếu mặt mây không tính, mưa/quang/không rõ thì chặn', () => {
    expect(topVote({ status: 'SEA', observerAlt: 1600, perModel: pm(1500, 1500, null) }).below).toBe(0);
    for (const status of ['RAIN', 'CLEAR', 'UNKNOWN']) expect(topVote({ status, observerAlt: 1600, perModel: pm(900, 900, 900) }).ok).toBe(false);
  });
  it('chỉ đếm 3 mô hình của bảng xếp hạng', () => {
    expect(topVote({ status: 'SEA', observerAlt: 1600, perModel: [{ model: 'jma_seamless', cloudTop: 500 }, ...pm(900, null, null)] }).below).toBe(1);
  });
});

describe('thước đo', () => {
  const fc = (date: string, old: boolean, neu: boolean): Fc => ({ date, key: 'A', name: 'A', observerAlt: 1, status: 'SEA', deltaH: 0, tops: [], old, neu });
  const lb = (date: string, truth: any): Label => ({ date, key: 'A', truth, src: 'người đi' });
  const F = [fc('2026-12-01', false, true), fc('2026-12-02', false, true), fc('2026-12-03', false, true), fc('2026-12-04', false, false)];
  const L = [lb('2026-12-01', 'SEA'), lb('2026-12-02', 'NO_SEA')];
  it('đếm bắt, sót, nhầm và nền', () => {
    expect(count(F, L, 'neu')).toMatchObject({ co: 1, khong: 1, bat: 1, sot: 0, nham: 1, dungKhong: 0 });
    expect(count(F, L, 'neu').nen).toBeCloseTo(2 / 3);
    expect(count(F, L, 'old')).toMatchObject({ bat: 0, sot: 1, nham: 0, dungKhong: 1, nen: 0 });
  });
  it('báo nhầm nhiều hơn là trượt T3', () => {
    expect(judge(F, L, { bat: { lo: 1, hi: 1 }, honNen: { lo: 1, hi: 1 } }, '2026-12-02').find(t => t.id === 'T3')!.ok).toBe(false);
  });
});

describe('trang trong app khớp phép đo', () => {
  const data = JSON.parse(readFileSync('public/accuracy/compare-v1.json', 'utf-8')) as CompareFile;
  const labels = JSON.parse(readFileSync('data/holdout/gc154-labels.json', 'utf-8')) as Label[];
  const F = loadForecasts().filter(f => f.date >= data.rieng.tu && f.date <= data.rieng.den);
  const has = new Set(F.map(f => `${f.date}|${f.key}`));
  const L = labels.filter(l => has.has(`${l.date}|${l.key}`));
  it('tính lại từ bản chụp và nhãn đóng băng ra đúng số trong tệp', () => {
    expect(count(F, L, 'old')).toEqual(data.rieng.cu);
    expect(count(F, L, 'neu')).toEqual(data.rieng.moi);
    expect(L.length).toBe(data.rieng.nhan);
    const boot = bootstrapDiff(F, L);
    expect(boot).toEqual(data.rieng.khoang90);
    expect(judge(F, L, boot, '2026-12-13')).toEqual(data.tieuChi);
    for (const s of data.rieng.spots) expect(count(F.filter(f => f.key === s.key), L.filter(l => l.key === s.key), 'neu')).toEqual(s.moi);
  }, 20_000); // tính nặng, máy bận từng quá 5 giây
  it('trang nói rõ chưa đổi, đủ bốn con số, và nơi chưa đo được báo nhầm', () => {
    const html = renderToStaticMarkup(React.createElement(AccuracyView, { data }));
    expect(data.dat).toBe(false);
    expect(html).toContain('App vẫn dùng cách cũ');
    for (const s of [rightOf(data.rieng.cu), rightOf(data.rieng.moi), `${data.rieng.moi.sot}/${data.rieng.moi.co}`, `${data.rieng.moi.nham}/${data.rieng.moi.khong}`, 'chưa đo được', 'Fansipan', 'Tà Xùa']) expect(html).toContain(s);
    expect(html).not.toMatch(/[–—]/);
  });
  it('luật U chỉ được dùng ở dòng thử nghiệm, không ở nơi nào khác trong app', () => {
    const files = ['App.tsx', 'index.tsx', ...['services', 'components'].flatMap(d => readdirSync(d).map(f => `${d}/${f}`))].filter(f => /\.tsx?$/.test(f));
    const using = (w: string) => files.filter(f => new RegExp(`from '[^']*/${w}'`).test(readFileSync(f, 'utf-8'))).sort();
    expect(using('worthRule')).toEqual(['services/trialVote.ts']);
    expect(using('trialVote')).toEqual(['components/TrialVoteNote.tsx']);
    expect(using('TrialVoteNote')).toEqual(['components/AnalysisResult.tsx']);
    for (const f of ['App.tsx', 'services/rankingService.ts', 'services/cloudScoreEngine.ts', 'services/geminiService.ts'])
      expect(readFileSync(f, 'utf-8')).not.toMatch(/worthRule|trialVote|topVote/i);
  });
});
