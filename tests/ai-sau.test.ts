// g6da1: số liệu engine phải tới người dùng TRƯỚC khi lời bình AI về; AI chậm hay hỏng không giữ chân kết quả.
import { describe, it, expect, vi } from 'vitest';

const ai = vi.hoisted(() => ({ release: (_: any) => {}, fail: (_: any) => {}, asked: 0 }));
vi.mock('@google/genai', () => ({
  Type: {},
  GoogleGenAI: class {
    models = {
      generateContent: () => { ai.asked++; return new Promise((res, rej) => { ai.release = res; ai.fail = rej; }); },
    };
  },
}));
vi.mock('../services/weatherService', async (orig) => ({
  ...(await orig<typeof import('../services/weatherService')>()),
  fetchMountainWeather: async () => ({
    mountainInfo: { name: 'Đỉnh Pha Luông', lat: 20.67, lon: 104.65, elevation: 1700, zone: 'A_CLOUD_TRAP' },
    valleyElevation: 900, valleySource: 'PROFILE', modelsCompared: [],
    days: [{ date: '2026-12-07', quality: 'NO_DATA', daysAhead: 1, models: {}, sun_times: { sunrise: '06:20', sunset: '17:20' } }],
  }),
}));

import { analyzeWeatherData } from '../services/geminiService';

const input = { locationName: 'Đỉnh Pha Luông', startDate: '2026-12-07', endDate: '2026-12-07', observerAlt: 1600, model: 'gemini-3.8-flash' };
const tick = () => new Promise(r => setTimeout(r, 20));

describe('lời bình AI không chặn kết quả (g6da1)', () => {
  it('giao kết quả engine khi AI còn đang treo, rồi mới ghép lời bình, số không đổi', async () => {
    let early: any, done: any;
    const p = analyzeWeatherData(input, b => { early = b; }).then(r => { done = r; });
    await vi.waitFor(() => expect(ai.asked).toBe(1), { timeout: 4000 });
    expect(early?.aiPending).toBe(true);
    expect(early.aiNarrative).toBe(false);
    expect(done).toBeUndefined();
    ai.release({ text: JSON.stringify({ overallStrategy: 'lời AI', days: [] }) });
    await p;
    expect(done.aiNarrative).toBe(true);
    expect(done.aiPending).toBeFalsy();
    expect(done.overallStrategy).toBe('lời AI');
    expect(done.overallScore).toBe(early.overallScore);
    expect(done.dailyForecasts.map((f: any) => f.score)).toEqual(early.dailyForecasts.map((f: any) => f.score));
  });

  it('AI hỏng: trả bản engine và hết trạng thái chờ', async () => {
    let early: any;
    const p = analyzeWeatherData(input, b => { early = b; });
    await vi.waitFor(() => expect(ai.asked).toBe(2));
    ai.fail(new Error('401 unauthorized'));
    const r = await p;
    await tick();
    expect(early.aiPending).toBe(true);
    expect(r.aiPending).toBeFalsy();
    expect(r.aiNarrative).toBe(false);
  });
});
