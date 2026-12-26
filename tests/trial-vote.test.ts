/** Dòng "Thử nghiệm" theo luật U (g5f6b): đúng điểm, đúng sáng mai, chỉ khi U báo đi, có nhắc gió và mù, cùng đầu vào với bảng xếp hạng. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import flag from '../data/trial-vote-flag.json';
import { TrialVoteView } from '../components/TrialVoteNote';
import { MOUNTAIN_DB } from '../constants/mountains';
import { rankSpotsForDawn } from '../services/rankingService';
import { fetchTrialNote, TRIAL_SPOTS, TRIAL_WIND_KMH, trialDate, trialInput, trialNote, trialUrl, underTrial, windAt } from '../services/trialVote';
import { HOURLY_VARS, PRESSURE_LEVELS } from '../services/weatherService';
import { topVote, TOP_VOTE_MODELS } from '../services/worthRule';

const DAY = '2026-12-27', PREV = '2026-12-26';
const NOW = new Date('2026-12-26T20:00:00+07:00');
type Opt = { wet?: number[]; wind?: number[]; rain?: number; cap?: boolean; drop?: string };
/** Trời ẩm tới độ cao `wet` (m) và khô bên trên, riêng từng mô hình; ẩm = 0 là không có mây. */
function synth({ wet = [1000, 1000, 1000], wind = [5, 5, 5], rain = 0, cap = true, drop }: Opt = {}) {
  const time = [PREV, DAY].flatMap(d => Array.from({ length: 24 }, (_, h) => `${d}T${String(h).padStart(2, '0')}:00`));
  const h: Record<string, any> = { time };
  TOP_VOTE_MODELS.forEach((m, i) => { for (const v of HOURLY_VARS) {
    const lvl = PRESSURE_LEVELS.find(l => v.endsWith(`_${l.p}hPa`)), z = lvl?.approxH ?? 0, w = wet[i];
    const x = v.startsWith('wind_speed') ? wind[i]
      : lvl ? (v.startsWith('geopotential') ? z : v.startsWith('temperature') ? (!cap || z <= w ? 20 - 6.5 * z / 1000 : 22 - 3 * z / 1000)
        : v.startsWith('relative') ? (z <= w ? 98 : 25) : z <= w ? 95 : 0)
      : v === 'relative_humidity_2m' ? (w ? 99 : 60) : v === 'temperature_2m' ? (cap ? 14 : 22) : v === 'dew_point_2m' ? (w ? (cap ? 13.8 : 21.8) : 6)
      : v === 'cloud_cover_low' ? (w ? 95 : 0) : v === 'precipitation' ? rain : v.startsWith('cloud_cover') ? 0 : 5;
    h[`${v}_${m}`] = time.map(() => (m === drop ? null : x));
  } });
  return h;
}
const html = (o: Opt, key = 'TA_XUA_SON_LA') => {
  const n = trialNote(key, DAY, synth(o));
  return n ? renderToStaticMarkup(React.createElement(TrialVoteView, { note: n })) : '';
};

describe('1. chỉ Fansipan và Tà Xùa', () => {
  it('danh sách đúng hai mã, có nhãn khi chấm, đáy thung lũng trùng bản dùng khi chụp', () => {
    expect(Object.keys(TRIAL_SPOTS).sort()).toEqual(['FANSIPAN', 'TA_XUA_SON_LA']);
    const labels = JSON.parse(readFileSync('data/holdout/gc154-labels.json', 'utf-8')), seed = JSON.parse(readFileSync('data/valley-dem-seed.json', 'utf-8'));
    for (const [k, v] of Object.entries(TRIAL_SPOTS)) { expect(labels.some((l: any) => l.key === k)).toBe(true); expect(seed[k].v).toBe(v); }
  });
  it('mọi điểm khác trong thư viện đều không hiện, dù dữ liệu giống hệt', () => {
    for (const [k, m] of Object.entries(MOUNTAIN_DB)) {
      expect(trialDate(k, m.elevation, [DAY], true, NOW), k).toBe(k in TRIAL_SPOTS ? DAY : null);
      if (!(k in TRIAL_SPOTS)) expect(trialNote(k, DAY, synth()), k).toBeNull();
    }
    expect(trialDate(undefined, 1800, [DAY], true, NOW)).toBeNull();
    expect(trialDate('CUSTOM', 1800, [DAY], true, NOW)).toBeNull();
  });
  it('chọn chỗ đứng khác độ cao đã chấm thì không hiện', () => {
    expect(trialDate('TA_XUA_SON_LA', 1850, [DAY], true, NOW)).toBe(DAY);
    for (const alt of [1500, 1749, 1851, undefined]) expect(trialDate('TA_XUA_SON_LA', alt, [DAY], true, NOW)).toBeNull();
  });
});

describe('2. chỉ sáng mai', () => {
  it('kết quả không có sáng mai thì không hiện, có nhiều ngày thì chỉ hỏi sáng mai', () => {
    expect(trialDate('FANSIPAN', 3143, [PREV, '2026-12-28'], true, NOW)).toBeNull();
    expect(trialDate('FANSIPAN', 3143, [PREV, DAY, '2026-12-28'], true, NOW)).toBe(DAY);
  });
  it('ngày theo giờ Việt Nam', () => {
    expect(trialDate('FANSIPAN', 3143, [PREV, DAY], true, new Date('2026-12-26T00:30:00+07:00'))).toBe(DAY);
    expect(trialDate('FANSIPAN', 3143, [PREV, DAY], true, new Date('2026-12-27T00:30:00+07:00'))).toBeNull();
  });
});

describe('3. chỉ khi U báo nên đi và đủ dữ liệu', () => {
  it('báo đi thì có, chưa đủ số mô hình / mưa / quang thì không', () => {
    expect(html({})).toContain('data-testid="trial-vote"');
    expect(html({}, 'FANSIPAN')).toContain('Fansipan');
    expect(html({ wet: [1000, 0, 0] })).toBe('');
    expect(html({ wet: [1000, 1000, 0] }, 'FANSIPAN')).toBe('');
    const mua = synth({ rain: 5, cap: false }), vote = trialInput('TA_XUA_SON_LA', DAY, mua)!.vote;
    expect(vote.status).toBe('RAIN'); expect(topVote({ ...vote, status: 'SEA' }).ok).toBe(true);   // đủ phiếu, chỉ vì mưa mà im
    expect(trialNote('TA_XUA_SON_LA', DAY, mua)).toBeNull();
    expect(html({ wet: [0, 0, 0] })).toBe('');
  });
  it('thiếu một mô hình là thiếu dữ liệu, kể cả khi hai mô hình còn lại đủ phiếu', () => {
    for (const drop of TOP_VOTE_MODELS) expect(html({ drop }), drop).toBe('');
    const noWind = synth(); noWind[`wind_speed_700hPa_${TOP_VOTE_MODELS[1]}`].fill(null);
    expect(trialNote('TA_XUA_SON_LA', DAY, noWind)).toBeNull();
    for (const bad of [undefined, null, {}, { time: [] }]) expect(trialNote('TA_XUA_SON_LA', DAY, bad)).toBeNull();
  });
  describe('lượt tải', () => {
    afterEach(() => vi.unstubAllGlobals());
    const stub = (r: () => Response) => vi.stubGlobal('fetch', vi.fn(async () => r()));
    it('trả lời thường thì hiện; lỗi HTTP hoặc bản cất cũ trong máy thì không', async () => {
      const body = JSON.stringify({ hourly: synth() });
      stub(() => new Response(body)); expect(await fetchTrialNote('TA_XUA_SON_LA', DAY)).toMatchObject({ date: DAY });
      stub(() => new Response(body, { status: 429 })); expect(await fetchTrialNote('TA_XUA_SON_LA', DAY)).toBeNull();
      stub(() => new Response(body, { headers: { 'x-ch-fetched-at': '1' } })); expect(await fetchTrialNote('TA_XUA_SON_LA', DAY)).toBeNull();
    });
  });
});

describe('4 và 5. lời hiển thị', () => {
  it('không phần trăm, nói rõ đang thử, có thể khác kết luận chính, có thể gặp mù', () => {
    for (const k of Object.keys(TRIAL_SPOTS)) for (const wind of [[5, 5, 5], [50, 50, 50]]) {
      const t = html({ wind }, k).replace(/<[^>]*>/g, ' ');
      expect(t).not.toMatch(/%|phần trăm|[–—]/);
      for (const s of ['Thử nghiệm', 'Sáng mai 27/12', 'đang thử', 'khác kết luận chính', 'gặp mù trên đỉnh']) expect(t).toContain(s);
    }
  });
  it('nhắc gió khi có mô hình báo trên 35 km/h ở chỗ đứng', () => {
    expect(TRIAL_WIND_KMH).toBe(35);
    expect(html({ wind: [35, 35, 35] })).not.toContain('trial-vote-wind');
    const t = html({ wind: [5, 42, 5] }, 'FANSIPAN');
    expect(t).toContain('trial-vote-wind'); expect(t).toContain('42 km/h');
  });
  it('gió lấy ở độ cao đứng, không lấy nguyên gió 850 hPa', () => {
    const m: any = { wind850_dawn_max: 10, wind700_dawn_max: 50, levels: [{ p: 850, h: 1500 }, { p: 700, h: 3100 }] };
    expect(windAt(m, 2300)).toBe(30); expect(windAt(m, 3143)).toBe(50); expect(windAt(m, 1200)).toBe(10);
  });
});

describe('6. cùng đầu vào với bảng xếp hạng (thứ đã đem chấm)', () => {
  beforeEach(() => { const mem = new Map<string, string>(Object.entries({ cloudhunter_valley_dem_v2: readFileSync('data/valley-dem-seed.json', 'utf-8') }));
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } }); });
  afterEach(() => vi.unstubAllGlobals());
  it('cùng tham số gọi, cùng trạng thái và mặt mây từng mô hình', async () => {
    const hourly = synth({ wet: [1000, 2200, 1500], wind: [20, 12, 30] }); let asked = '';
    vi.stubGlobal('fetch', vi.fn(async (u: any) => { asked = String(u); const n = new URL(asked).searchParams.get('latitude')!.split(',').length;
      return new Response(JSON.stringify(Array.from({ length: n }, () => ({ hourly })))); }));
    const rows = await rankSpotsForDawn(DAY), all = new URL(asked).searchParams;
    for (const key of Object.keys(TRIAL_SPOTS)) {
      const mine = new URL(trialUrl(key, DAY)).searchParams, row = rows.find(r => r.key === key)!;
      for (const p of ['hourly', 'models', 'start_date', 'end_date', 'timezone']) expect(mine.get(p), p).toBe(all.get(p));
      const i = all.get('latitude')!.split(',').findIndex((v, j) => v === mine.get('latitude') && all.get('longitude')!.split(',')[j] === mine.get('longitude'));
      expect(i).toBeGreaterThanOrEqual(0); expect(mine.get('elevation')).toBe(all.get('elevation')!.split(',')[i]);
      const x = trialInput(key, DAY, hourly)!;
      expect(x.vote).toEqual({ status: row.status, observerAlt: row.elevation, perModel: row.perModel!.map(({ model, cloudTop }) => ({ model, cloudTop })) });
      expect(topVote(x.vote)).toEqual(topVote({ status: row.status, observerAlt: row.elevation, perModel: row.perModel! }));
    }
  });
});

describe('công tắc và đánh dấu nhãn', () => {
  it('tắt là không điểm nào, ngày nào được hiện', () => {
    for (const k of Object.keys(TRIAL_SPOTS)) expect(trialDate(k, MOUNTAIN_DB[k].elevation, [DAY], false, NOW)).toBeNull();
    expect(typeof flag.enabled).toBe('boolean');
  });
  it('nhãn từ ngày bắt đầu ở hai điểm này nhận ra được', () => {
    const f = { tuBuoiSang: '2026-12-27', denBuoiSang: null };
    expect(underTrial('FANSIPAN', '2026-12-26', f)).toBe(false); expect(underTrial('FANSIPAN', '2026-12-27', f)).toBe(true);
    expect(underTrial('LAO_THAN', '2026-12-27', f)).toBe(false);
    expect(underTrial('FANSIPAN', '2027-01-20', { ...f, denBuoiSang: '2027-01-19' })).toBe(false);
  });
});
