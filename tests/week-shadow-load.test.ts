// Nhịp gọi bóng 6 mô hình của bản chụp tuần trước hạn mức phút Open-Meteo (g2efe, 04/12/2026). Máy chủ + đồng hồ GIẢ.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { loadWithShadow, SHADOW_WAITS_MS } from '../scripts/week-shadow-load';
import { rankSpotsForWeekWithShadow } from '../services/rankingService';
import { seedValleyCache } from '../scripts/valley-seed';

afterEach(() => { vi.unstubAllGlobals(); });

/** 600 lượt/phút: đã tiêu quá 600 trong 60 giây gần nhất thì trả 429, như số đo 28/11 -> 03/12. */
function fakeServer() {
  let now = 0;
  const used = [{ t: 0, w: 800 }];            // bản chụp chính vừa gọi xong
  const log: string[] = [];
  const call = (name: string, w: number) => async () => {
    log.push(`${name}@${now / 1000}`);
    if (used.filter(u => now - u.t < 60_000).reduce((s, u) => s + u.w, 0) >= 600)
      throw new Error('HTTP 429 từ api.open-meteo.com (Minutely API request limit exceeded. Please try again in one minute.)');
    used.push({ t: now, w });
    return name;
  };
  return { log, shadow: call('bong', 1400), plain: call('3mh', 740), sleep: async (ms: number) => { now += ms; } };
}
const quiet = () => {};

describe('loadWithShadow', () => {
  it('ngay sau bản chụp chính vẫn lấy được bóng ở lượt đầu, không ăn 429', async () => {
    const s = fakeServer();
    const r = await loadWithShadow({ ...s, log: quiet });
    expect(r).toEqual({ rows: 'bong', shadowError: null });
    expect(s.log).toHaveLength(1);
  });
  it('đối chứng âm: không nghỉ (nhịp cũ) thì đúng là ăn 429 rồi lùi về 3 mô hình', async () => {
    const s = fakeServer();
    const r = await loadWithShadow({ ...s, log: quiet, waits: [0] });
    expect(r.rows).toBe('3mh');
    expect(r.shadowError).toContain('429');
  });
  it('lượt đầu 429 (việc khác dùng chung IP) thì thử lại và vẫn ra bóng', async () => {
    let n = 0;
    const r = await loadWithShadow({
      shadow: async () => { if (++n < 3) throw new Error('HTTP 429'); return 'bong'; },
      plain: async () => '3mh', log: quiet, sleep: async () => {},
    });
    expect([r.rows, r.shadowError, n]).toEqual(['bong', null, SHADOW_WAITS_MS.length]);
  });
  it('429 theo NGÀY: không thử lại; không được lùi (--can-bong) thì ném lỗi', async () => {
    let n = 0;
    await expect(loadWithShadow({
      shadow: async () => { n++; throw new Error('HTTP 429 (Daily API request limit exceeded)'); },
      plain: null, log: quiet, sleep: async () => {},
    })).rejects.toThrow('KHÔNG lùi');
    expect(n).toBe(1);
  });
  it('lỗi HTTP 429 thật từ tầng gọi mạng mang theo lý do Open-Meteo ghi trong thân', async () => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) });
    seedValleyCache();
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ error: true, reason: 'Daily API request limit exceeded.' }), { status: 429 }));
    await expect(rankSpotsForWeekWithShadow('2026-12-04', ['2026-12-05'])).rejects.toThrow(/HTTP 429 .*Daily API request limit/);
  });
});
