import { loadWideSea } from '../scripts/wide-sea-load';
/** Thẻ thử nghiệm "biển mây diện rộng" (g7967): luật H đúng như đăng ký trước, thiếu số thì nói thiếu. */
import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'fs';
import { fetchWideSea, wideSeaDay, WIDE_SEA, WIDE_SEA_CELLS, type WideSeaHourly } from '../services/wideSea';
import { friendlyError } from '../services/errorText';

const D = '2026-12-05';
const cell = (low: number | null, rh: number | null): WideSeaHourly => {
  const time = Array.from({ length: 24 }, (_, h) => `${D}T${String(h).padStart(2, '0')}:00`);
  // Ngoài 02-06h đặt giá trị ngược hẳn: lấy nhầm khung giờ là test đỏ.
  const inWin = (h: number) => h >= 2 && h <= 6;
  return {
    time,
    cloud_cover_low: time.map((_, h) => (inWin(h) ? low : 0)),
    relative_humidity_700hPa: time.map((_, h) => (inWin(h) ? rh : 100)),
  };
};
const four = (low: number, rh: number) => WIDE_SEA_CELLS.map(() => cell(low, rh));
afterEach(() => vi.unstubAllGlobals());

describe('luật H', () => {
  it('ngưỡng, giờ và 4 ô đúng như đã đăng ký trước', () => {
    expect(WIDE_SEA).toEqual({ lowMin: 45, rh700Max: 50, hours: [2, 3, 4, 5, 6] });
    const src = fs.readFileSync('scripts/regional-days.ts', 'utf8');
    for (const c of WIDE_SEA_CELLS) expect(src).toContain(`${c.key}: { lat: ${c.lat}, lon: ${c.lon},`);
    expect(fs.readFileSync('NHAT-KY-HIEU-CHINH.md', 'utf8')).toContain('cloud_cover_low >= 45 VÀ relative_humidity_700hPa < 50');
  });
  it('mây thấp >= 45 và RH700 < 50 thì bật; đúng mép', () => {
    expect(wideSeaDay(D, four(45, 49)).state).toBe('ON');
    expect(wideSeaDay(D, four(44, 30)).state).toBe('OFF');
    expect(wideSeaDay(D, four(90, 50)).state).toBe('OFF');
  });
  it('lấy trung bình 4 ô, không đòi từng ô', () => {
    const cells = [cell(100, 20), cell(100, 20), cell(0, 60), cell(0, 60)];
    expect(wideSeaDay(D, cells)).toMatchObject({ state: 'ON', low: 50, rh700: 40 });
  });
  it('thiếu một giờ, một ô hoặc cả ngày: NO_DATA, không tính phần còn lại', () => {
    const hole = four(90, 20);
    hole[2].cloud_cover_low[4] = null;
    expect(wideSeaDay(D, hole)).toEqual({ date: D, state: 'NO_DATA', low: null, rh700: null });
    expect(wideSeaDay(D, four(90, 20).slice(0, 3)).state).toBe('NO_DATA');
    expect(wideSeaDay('2026-12-25', four(90, 20)).state).toBe('NO_DATA');
  });
});

describe('tải dự báo', () => {
  it('một lượt gọi cho cả 4 ô', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify(four(80, 30).map(hourly => ({ hourly }))), { status: 200 }));
    vi.stubGlobal('fetch', f);
    const r = await fetchWideSea([D]);
    expect(r.days[0].state).toBe('ON');
    expect(r.fromCache).toBe(false);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('429 theo ngày vẫn được nói đúng bằng tiếng Việt', async () => {
    vi.stubGlobal('fetch', async () => new Response('{"reason":"Daily API request limit exceeded."}', { status: 429 }));
    const msg = await fetchWideSea([D]).then(() => '', e => String(e.message));
    expect(friendlyError(msg)?.kind).toBe('daily');
  });
  it('trả thiếu ô thì báo lỗi, không im lặng', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify([{ hourly: cell(80, 30) }]), { status: 200 }));
    await expect(fetchWideSea([D])).rejects.toThrow(/không đủ 4 ô/);
  });
});

it('chỉ là hiển thị: engine và bảng xếp hạng không đọc cờ này', () => {
  for (const f of ['services/cloudScoreEngine.ts', 'services/rankingService.ts', 'services/geminiService.ts']) {
    expect(fs.readFileSync(f, 'utf8')).not.toMatch(/wideSea/i);
  }
});

describe('lấy cờ cho bản chụp tối (ga994)', () => {
  it('429 theo phút: nghỉ trước khi gọi rồi thử lại, được thì giữ số', async () => {
    const waits: number[] = []; let n = 0;
    const r = await loadWideSea(async () => { if (++n === 1) throw new Error('Minutely API request limit exceeded'); return { days: [] }; }, () => {}, async ms => { waits.push(ms); });
    expect(r).toEqual({ days: [] });
    expect(waits).toEqual([75_000, 120_000]);
  });
  it('hỏng hết lượt thì trả lý do, không ném làm hỏng bản chụp chính', async () => {
    const r = await loadWideSea(async () => { throw new Error('hỏng'); }, () => {}, async () => {});
    expect((r as { error: string }).error).toContain('hỏng');
  });
});

describe('điểm hay có biển mây ngày diện rộng (g4788)', () => {
  it('xếp theo tỉ lệ, bỏ điểm quá ít ngày', async () => {
    const { topWideSpots } = await import('../services/wideSea');
    const f: any = { wideDays: 9, dateRange: ['2026-09-06', '2026-12-06'], spots: {
      A: { name: 'A', alt: 2000, sea: 5, n: 10 }, B: { name: 'B', alt: 2000, sea: 9, n: 10 },
      C: { name: 'C', alt: 2000, sea: 3, n: 3 } } };
    expect(topWideSpots(f).map(x => x.key)).toEqual(['B', 'A']);
  });
});
