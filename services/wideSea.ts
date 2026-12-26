/**
 * wideSea.ts - cờ THỬ NGHIỆM "biển mây diện rộng kiểu sáng 05/12" (luật H, phiếu g737d, hiện lên app ở g7967).
 *
 * ĐÃ CHẤM, TRƯỢT (26/12/2026, gc154): luật nghĩ ra SAU khi xem 05/12, đăng ký trước trong NHAT-KY-HIEU-CHINH.md; đủ
 * >= 8 ngày bật có nhãn nên chấm một lần: diện rộng 6/10 khi bật, 8/11 khi tắt. Đừng chấm lại. KHÔNG tham gia điểm/trạng thái/đáng đi. Không đổi ngưỡng/ô/giờ theo kết quả.
 *
 * H bật cho sáng d khi trung bình 02-06h VN của 4 ô núi (Open-Meteo ecmwf_ifs025) có mây thấp >= 45%
 * VÀ độ ẩm 700 hPa < 50%. Chỉ bắt MỘT kiểu ngày diện rộng ("hồi ẩm sau gió mùa, nắp khô"), không phải mọi kiểu.
 */
import { cachedStampOf } from './freshness';

export const WIDE_SEA = { lowMin: 45, rh700Max: 50, hours: [2, 3, 4, 5, 6] } as const;
export const WIDE_SEA_CELLS = [
  { key: 'SAPA', lat: 22.33, lon: 103.84 },
  { key: 'MU_CANG_CHAI', lat: 21.85, lon: 104.09 },
  { key: 'MOC_CHAU', lat: 20.75, lon: 104.65 },
  { key: 'HA_GIANG', lat: 23.2, lon: 105.3 },
] as const;
/** Quá số ngày này thì ghi "còn xa, hay đổi" (đo 30/11: dự báo lead xa gần như không có kỹ năng). */
export const WIDE_SEA_FAR_DAYS = 3;

export interface WideSeaHourly {
  time: string[];
  cloud_cover_low: (number | null)[];
  relative_humidity_700hPa: (number | null)[];
}
export interface WideSeaDay {
  date: string;
  state: 'ON' | 'OFF' | 'NO_DATA';
  low: number | null;     // mây thấp đêm, trung bình 4 ô (%)
  rh700: number | null;   // độ ẩm 700 hPa, trung bình 4 ô (%)
}

/** Thiếu BẤT KỲ ô/giờ nào thì NO_DATA: không lấy trung bình của phần còn lại. */
export function wideSeaDay(date: string, cells: WideSeaHourly[]): WideSeaDay {
  const lows: number[] = [], rhs: number[] = [];
  const want = WIDE_SEA_CELLS.length * WIDE_SEA.hours.length;
  for (const c of cells) {
    for (const h of WIDE_SEA.hours) {
      const i = c.time.indexOf(`${date}T${String(h).padStart(2, '0')}:00`);
      if (i < 0) continue;
      const lo = c.cloud_cover_low[i], rh = c.relative_humidity_700hPa[i];
      if (typeof lo === 'number' && typeof rh === 'number') { lows.push(lo); rhs.push(rh); }
    }
  }
  if (cells.length !== WIDE_SEA_CELLS.length || lows.length !== want) return { date, state: 'NO_DATA', low: null, rh700: null };
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const low = mean(lows), rh700 = mean(rhs);
  return { date, state: low >= WIDE_SEA.lowMin && rh700 < WIDE_SEA.rh700Max ? 'ON' : 'OFF', low: Math.round(low), rh700: Math.round(rh700) };
}

export interface WideSeaForecast { days: WideSeaDay[]; fetchedAt: number; fromCache: boolean }

export async function fetchWideSea(dates: string[]): Promise<WideSeaForecast> {
  const url = 'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${WIDE_SEA_CELLS.map(c => c.lat).join(',')}&longitude=${WIDE_SEA_CELLS.map(c => c.lon).join(',')}`
    + '&hourly=cloud_cover_low,relative_humidity_700hPa&models=ecmwf_ifs025&timezone=Asia%2FHo_Chi_Minh&forecast_days=9';
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 30_000);
  try {
    const res = await fetch(url, { signal: abort.signal });
    // Giữ thân phản hồi trong thông điệp: friendlyError cần nó để phân biệt hết lượt theo NGÀY/giờ/phút.
    if (!res.ok) throw new Error(`api.open-meteo.com HTTP ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`);
    const json = await res.json();
    if (!Array.isArray(json) || json.length !== WIDE_SEA_CELLS.length || json.some(j => !j?.hourly?.time)) {
      throw new Error('Open-Meteo trả dữ liệu không đủ 4 ô núi');
    }
    const cells: WideSeaHourly[] = json.map(j => j.hourly);
    const stamp = cachedStampOf(res);
    return { days: dates.map(d => wideSeaDay(d, cells)), fetchedAt: stamp ?? Date.now(), fromCache: stamp !== null };
  } finally {
    clearTimeout(timer);
  }
}

/** Điểm nào hay có biển mây vào ngày diện rộng THẬT (g4788, 07/12/2026). Chỉ đếm từ bản chụp + vệ tinh, không phải dự báo. */
export interface WideSpot { key: string; name: string; alt: number; sea: number; n: number }
export interface WideSpotsFile { wideDays: number; dateRange: [string, string]; spots: Record<string, Omit<WideSpot, 'key'>> }
export const WIDE_SPOTS_MIN_N = 8;
export function topWideSpots(f: WideSpotsFile, limit = 8): WideSpot[] {
  return Object.entries(f.spots).map(([key, v]) => ({ key, ...v }))
    .filter(x => x.n >= WIDE_SPOTS_MIN_N)
    .sort((a, b) => b.sea / b.n - a.sea / a.n || b.n - a.n).slice(0, limit);
}
let spotsCache: Promise<WideSpotsFile | null> | null = null;
export function loadWideSpots(base = (import.meta as any).env?.BASE_URL || '/'): Promise<WideSpotsFile | null> {
  if (!spotsCache) {
    spotsCache = fetch(`${base}wide-sea-spots.json`).then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(d => { if (!d) spotsCache = null; return d; });
  }
  return spotsCache;
}
