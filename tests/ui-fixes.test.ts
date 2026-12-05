// Đợt soát app như người đi phượt dùng điện thoại, mạng chậm (phiếu g988e, 04/12/2026): 5 lỗi hiển thị.
// Không gọi mạng: fetch bị giả tại chỗ.
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { LoadingToast } from '../components/LoadingToast';
import { LoadError, SavedCopyNote } from '../components/NetNotice';
import { libraryOnlySpots, quickPickAlt, defaultObserverAlt } from '../components/InputForm';
import { FETCHED_AT_HEADER, cachedStampOf, freshnessLine, ageText } from '../services/freshness';
import { friendlyError } from '../services/errorText';
import { viLabel } from '../services/viLabels';
import { cachedJson, resetServedAgeTracking, getServedFreshness, getMaxServedAgeMin } from '../services/weatherService';
import { sameSpotName } from '../services/rankingService';
import { stampCachedForecast } from '../vite.config';
import { NORTHWEST_PEAKS } from '../constants';
import { MOUNTAIN_DB } from '../constants/mountains';

afterEach(() => vi.unstubAllGlobals());

const jsonRes = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

describe('1. bấm điểm là thấy ngay đang tải', () => {
  it('có tên điểm, là vùng role=status', () => {
    const html = renderToStaticMarkup(React.createElement(LoadingToast, { spot: 'Tà Xùa' }));
    expect(html).toContain('role="status"');
    expect(html).toContain('Tà Xùa');
  });
  it('App chờ phân tích xong mới tắt cờ đang tải, và không hiện màn xác nhận khi chạy thẳng', () => {
    // Không có DOM để dựng App: canh đúng hai dòng đã gây lỗi (đo thật trên trình duyệt: cờ tắt sau 0,2 giây)
    const src = readFileSync(resolve(__dirname, '../App.tsx'), 'utf8');
    const submit = src.slice(src.indexOf('const handleInputSubmit'), src.indexOf('const runAnalysis'));
    expect(submit).toMatch(/await runAnalysis\(confirmed\)/);
    expect(submit.indexOf('setLocationAnalysis(locAnalysis)')).toBeGreaterThan(submit.indexOf('await runAnalysis(confirmed)'));
    expect(src).toContain('<LoadingToast spot={isLoading ? loadingSpot : null} />');
  });
  it('đối chứng: không tải thì không hiện gì', () => {
    expect(renderToStaticMarkup(React.createElement(LoadingToast, { spot: null }))).toBe('');
  });
});

describe('2. số liệu lấy từ bản đã lưu phải nói thật', () => {
  const stamp = Date.now() - 3 * 3600_000;

  it('service worker đóng giờ tải vào bản cất đệm, đúng tên header trang đọc', async () => {
    const out = await stampCachedForecast({ response: jsonRes({ a: 1 }) });
    expect(cachedStampOf(out!)).toBeGreaterThan(Date.now() - 5000);
    expect(out!.headers.get('access-control-expose-headers')).toContain(FETCHED_AT_HEADER);
    expect(await out!.json()).toEqual({ a: 1 });
  });
  it('đối chứng: phản hồi lỗi (429) không được cất đệm', async () => {
    expect(await stampCachedForecast({ response: jsonRes({ error: true }, 429) })).toBeNull();
  });
  it('hàm đóng giờ không tham chiếu gì bên ngoài (bị chép nguyên văn vào sw.js)', async () => {
    const alone = new Function(`return (${stampCachedForecast.toString()})`)() as typeof stampCachedForecast;
    expect(cachedStampOf((await alone({ response: jsonRes({}) }))!)).not.toBeNull();
  });
  it('cachedJson nhận ra bản đã lưu và giữ giờ tải gốc', async () => {
    vi.stubGlobal('fetch', async () => jsonRes({ ok: 1 }, 200, { [FETCHED_AT_HEADER]: String(stamp) }));
    resetServedAgeTracking();
    await cachedJson('https://api.open-meteo.com/v1/forecast?t=saved');
    expect(getServedFreshness()).toEqual({ fetchedAt: stamp, fromCache: true });
    expect(getMaxServedAgeMin()).toBeGreaterThanOrEqual(179);
  });
  it('đối chứng: tải thẳng từ mạng thì không bị coi là bản lưu; độ cao địa hình không tính tuổi', async () => {
    vi.stubGlobal('fetch', async (u: string) => jsonRes({ ok: 1 }, 200, u.includes('elevation') ? { [FETCHED_AT_HEADER]: String(stamp) } : {}));
    resetServedAgeTracking();
    await cachedJson('https://api.open-meteo.com/v1/elevation?t=live');
    await cachedJson('https://api.open-meteo.com/v1/forecast?t=live');
    expect(getServedFreshness().fromCache).toBe(false);
    expect(getServedFreshness().fetchedAt).toBeGreaterThan(Date.now() - 5000);
  });
  it('câu hiển thị: bản lưu thì cảnh báo, bản mới thì chỉ ghi giờ, quá 6 giờ thì nhắc tra lại', () => {
    const now = Date.parse('2026-12-04T11:00:00+07:00');
    const saved = freshnessLine(now - 3 * 3600_000, true, now);
    expect(saved.warn).toBe(true);
    expect(saved.text).toContain('08:00');
    expect(saved.text).toContain('3 giờ trước');
    expect(saved.text).toContain('BẢN ĐÃ LƯU');
    const live = freshnessLine(now - 60_000, false, now);
    expect(live.warn).toBe(false);
    expect(live.text).not.toContain('ĐÃ LƯU');
    expect(freshnessLine(now - 7 * 3600_000, false, now).warn).toBe(true);
    expect(ageText(50 * 3600_000)).toBe('2 ngày trước');
  });
  it('ghi chú bản lưu trong bảng xếp hạng có nút thử lại', () => {
    const html = renderToStaticMarkup(React.createElement(SavedCopyNote, { at: stamp, onRetry: () => {} }));
    expect(html).toContain('BẢN ĐÃ LƯU');
    expect(html).toContain('Thử lại');
  });
});

describe('3. lỗi 429 / mất mạng nói đúng bệnh', () => {
  it('giới hạn theo ngày: không hứa tự thử lại, nói giờ mở lại', async () => {
    vi.stubGlobal('fetch', async () => jsonRes({ error: true, reason: 'Daily API request limit exceeded. Please try again tomorrow.' }, 429));
    const msg = await cachedJson('https://api.open-meteo.com/v1/forecast?t=daily').then(() => '', e => e.message);
    const f = friendlyError(msg)!;
    expect(f.kind).toBe('daily');
    expect(f.autoRetry).toBe(false);
    expect(f.text).toContain('07:00');
  });
  it('đối chứng: 429 theo phút thì vẫn tự thử lại', () => {
    const f = friendlyError('HTTP 429 từ api.open-meteo.com (Minutely API request limit exceeded.)')!;
    expect(f.kind).toBe('rate');
    expect(f.autoRetry).toBe(true);
    expect(friendlyError('HTTP 429 từ api.open-meteo.com (Hourly API request limit exceeded.)')!.autoRetry).toBe(false);
  });
  it('mất mạng: câu tiếng Việt, không còn "Failed to fetch"', () => {
    const f = friendlyError('Failed to fetch khi gọi api.open-meteo.com')!;
    expect(f.kind).toBe('offline');
    expect(f.text).toContain('api.open-meteo.com');
    expect(f.text).not.toContain('Failed');
  });
  it('đối chứng: lỗi lạ giữ nguyên; khung lỗi luôn có nút thử lại', () => {
    expect(friendlyError('Không nhận diện được địa điểm')).toBeNull();
    const html = renderToStaticMarkup(React.createElement(LoadError, { prefix: 'Không xếp hạng được', error: 'lỗi lạ XYZ', onRetry: () => {} }));
    expect(html).toContain('lỗi lạ XYZ');
    expect(html).toContain('<button');
  });
});

describe('4. ô Chọn nhanh đủ điểm thư viện', () => {
  const extra = libraryOnlySpots();
  it('mọi điểm thư viện đều chọn được, đứng đúng độ cao đã xác thực', () => {
    for (const m of Object.values(MOUNTAIN_DB)) {
      const inPreset = NORTHWEST_PEAKS.some(p => sameSpotName(p.name, m.name));
      expect(inPreset || extra.includes(m), m.name).toBe(true);
    }
    expect(extra.map(m => m.name).join('|')).toContain('Sìn Hồ');
    for (const m of extra) expect(quickPickAlt(m.name)).toBe(m.elevation);
  });
  it('đối chứng: không lặp điểm đã có trong preset, preset giữ luật độ cao cũ', () => {
    for (const m of extra) expect(NORTHWEST_PEAKS.some(p => sameSpotName(p.name, m.name))).toBe(false);
    for (const p of NORTHWEST_PEAKS) expect(quickPickAlt(p.name)).toBe(defaultObserverAlt(p.name, p.altitude));
    expect(quickPickAlt('chỗ không có thật')).toBeUndefined();
  });
});

describe('5. nhãn tiếng Anh đổi ra tiếng Việt khi hiển thị', () => {
  it('các mã người dùng đã thấy trên bản thật', () => {
    expect(viLabel('level', 'HIGH')).toBe('Cao');
    expect(viLabel('status', 'FLUCTUATING')).toBe('Mây chập chờn');
    expect(viLabel('inversion', 'Strong')).toBe('Mạnh');
    expect(viLabel('vrii', 'Excellent')).toBe('Rất thuận');
    expect(viLabel('wind', 'Low')).toBe('Nhẹ');
    expect(viLabel('moisture', 'Deep')).toBe('Ẩm dày');
  });
  it('đối chứng: mã lạ giữ nguyên, rỗng thành "-"', () => {
    expect(viLabel('status', 'MOI_LA')).toBe('MOI_LA');
    expect(viLabel('level', undefined)).toBe('-');
  });
});

// Phiếu g52d9 (05/12/2026): ở điện thoại trang kết quả từng lồng 3 lớp khung (thẻ tổng quan > mặt cắt địa hình
// > ô con), chữ cách mép màn hình 64px và hai viền chạy song song. Ở dưới md, phần chiến thuật và mặt cắt địa hình
// chỉ ngăn bằng đường kẻ trên; khung/nền/bo góc chỉ bật từ md trở lên. Đo thật bằng Chromium 390px trong phiếu.
describe('g52d9. trang kết quả ở điện thoại không lồng khung', () => {
  const src = readFileSync(resolve(__dirname, '../components/AnalysisResult.tsx'), 'utf8');
  const classOf = (testid: string) => {
    const m = src.match(new RegExp(`data-testid="${testid}"[^>]*?className="([^"]+)"`));
    if (!m) throw new Error(`không thấy data-testid="${testid}" (đổi tên thì sửa phép kiểm)`);
    return m[1].split(/\s+/);
  };
  for (const id of ['terrain-section', 'strategy-section']) {
    it(`${id}: dưới md không có khung, nền, bo góc, đệm 4 phía`, () => {
      const base = classOf(id).filter(c => !c.includes(':'));
      expect(base).toContain('border-t');
      const boxy = base.filter(c => /^(border|rounded(-|$)|bg-|p-\d|px-\d|shadow)/.test(c) && c !== 'border-t' && !c.startsWith('border-slate'));
      expect(boxy).toEqual([]);
    });
  }
  it('thẻ tổng quan đệm 16px ở điện thoại', () => {
    const m = src.match(/id="ch-share-card" className="([^"]+)"/);
    expect(m && m[1].split(/\s+/)).toContain('p-4');
  });
});
