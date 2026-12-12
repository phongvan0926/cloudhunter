/**
 * weatherService — lấy dữ liệu khí tượng THẬT từ Open-Meteo cho bài toán biển mây.
 *
 * Nguyên tắc trung thực dữ liệu (thay cho "fail-safe generator" cũ):
 *  - KHÔNG BAO GIỜ bịa số. Ngày nào ngoài phạm vi dự báo → quality = NO_DATA, models rỗng.
 *  - Mỗi ngày mang nhãn DataQuality để UI hiển thị đúng độ tin cậy.
 *  - Dữ liệu lấy cho 2 ĐIỂM: đáy thung lũng (nơi biển mây hình thành) và vị trí đứng.
 *  - 6 mô hình toàn cầu (ECMWF/GFS/ICON/JMA/UKMO 10km/AIFS-AI) trong cùng 1 call → đồng thuận THẬT ở engine.
 */
import { MOUNTAIN_DB, MountainInfo } from '../constants/mountains';
import { cachedStampOf } from './freshness';
import { SunTimes, TerrainPoint, DataQuality, HourlyLevelProfile, EnsembleDay } from '../types';

export const WEATHER_MODELS = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless', 'jma_seamless', 'ukmo_seamless', 'ecmwf_aifs025_single'] as const;
export type WeatherModelId = (typeof WEATHER_MODELS)[number];

export const MODEL_LABELS: Record<string, string> = {
  ecmwf_ifs025: 'ECMWF IFS',
  gfs_seamless: 'GFS (NOAA)',
  icon_seamless: 'ICON (DWD)',
  jma_seamless: 'JMA GSM (Nhật)',
  ukmo_seamless: 'UKMO 10km (Anh)',
  ecmwf_aifs025_single: 'ECMWF AIFS (AI)',
};

/**
 * Các mực áp suất khai thác + độ cao XẤP XỈ (m ASL) — chỉ dùng khi API không trả
 * geopotential_height thật. GFS/ICON/UKMO có đủ 7 mực; ECMWF ifs025, JMA và AIFS chỉ có
 * 925/850/700 (các mực còn lại trả null → tự bị bỏ qua, không chèn mặc định).
 */
export const PRESSURE_LEVELS = [
  { p: 975, approxH: 320 },
  { p: 950, approxH: 540 },
  { p: 925, approxH: 760 },
  { p: 900, approxH: 990 },
  { p: 850, approxH: 1500 },
  { p: 800, approxH: 1950 },
  { p: 700, approxH: 3100 },
] as const;

/** Một mẫu tầng áp suất lúc ~06h — độ cao là geopotential THẬT nếu model cung cấp. */
export interface LevelSample {
  p: number;      // hPa
  h: number;      // m ASL
  hReal: boolean; // true = geopotential_height thật; false = xấp xỉ chuẩn
  t: number;      // °C
  rh: number;     // % (NaN nếu model không có)
  cc: number;     // % cloud cover của tầng (NaN nếu model không có)
}

/** Số liệu 1 ngày theo 1 mô hình — toàn bộ là số đo/đại lượng dẫn xuất từ API, không có giá trị chế tác. */
export interface DayModelData {
  // Cửa sổ bình minh 04:00–09:00 (giờ quyết định của biển mây)
  t_valley_dawn: number;      // T2m tại đáy thung lũng, trung bình 05–07h
  td_valley_dawn: number;
  t_obs_dawn: number;         // T2m tại vị trí đứng
  td_obs_dawn: number;
  cloud_low_dawn: number;     // % mây tầng thấp (≈ biển mây trong mô hình)
  cloud_mid_dawn: number;
  cloud_high_dawn: number;
  precip_dawn: number;        // mm tổng 04–09h
  wind850_dawn_max: number;   // km/h
  wind925_dawn_max: number;
  wind700_dawn_max?: number;  // km/h — gió tầng 700hPa, để nội suy gió tại cao độ đỉnh
  t925: number; t850: number; t700: number;    // lúc 06h (nhiệt tầng)
  rh925: number; rh850: number; rh700: number; // lúc 06h (ẩm tầng)
  // Cửa sổ đêm trước 19:00 (D-1) → 06:00 (D) — pha bức xạ hình thành nghịch nhiệt
  cloud_high_night: number;   // % mây cao trung bình đêm (chặn bức xạ → giết biển mây)
  wind925_night: number;      // km/h trung bình đêm trong thung lũng
  precip_night: number;       // mm tổng đêm
  rh2m_valley_night: number;  // % ẩm sát đất thung lũng ban đêm
  rh2m_valley_morning?: number; // % ẩm sát đất thung lũng TRUNG BÌNH 07-09h (g61ca 12/12/2026): chỉ để GHI bản chụp, engine KHÔNG đọc
  // engine-2.0: profile tầng thật + biến chẩn đoán (optional — model nào không có thì bỏ qua)
  levels?: LevelSample[];     // profile 06h các mực áp suất model này có dữ liệu
  blh_night_min?: number;     // m — boundary layer height tối thiểu ban đêm (GFS mới có)
  freezing_level?: number;    // m — mực đóng băng lúc bình minh (GFS/ICON)
  lifted_index?: number;      // chỉ số bất ổn định (GFS)
}

export interface DayData {
  date: string;
  quality: DataQuality;
  daysAhead: number;                              // so với hôm nay (0 = hôm nay)
  models: Partial<Record<WeatherModelId, DayModelData>>; // rỗng nếu NO_DATA
  sun_times: SunTimes;
  hourly_profile?: HourlyLevelProfile;            // mây theo tầng × giờ cho biểu đồ (dữ liệu thật)
  ensemble?: EnsembleDay;                         // 51 kịch bản ECMWF (best-effort)
  air?: AirQualityDay;                            // AOD/PM2.5 bình minh (best-effort)
}

export interface WeatherPackage {
  mountainInfo: MountainInfo;
  valleyElevation: number;
  valleySource: 'PROFILE' | 'DEM';
  days: DayData[];
  modelsCompared: string[];
  servedAgeMin?: number; // tuổi dữ liệu lớn nhất được phục vụ (phút) — >90' = cảnh báo stale
  fetchedAt?: number;      // giờ tải (ms) của số liệu dự báo cũ nhất trong gói
  fromSavedCopy?: boolean; // có số liệu lấy từ bản đã lưu trong máy (service worker)
}

// Cắt biến thừa là đúng (mỗi biến nhân chi phí quy đổi × mọi model × mọi lần gọi), nhưng
// PHẢI đối chiếu hai chiều: danh sách fetch ↔ danh sách engine thật sự đọc. wind_direction_850hPa
// cắt đúng (không ai đọc, nay đã bỏ luôn trường wind_dir850); relative_humidity_2m cắt SAI —
// valleySaturation vẫn đọc nó. Quy tắc: sửa HOURLY_VARS thì chạy lại scripts/audit-vars.ts.
// lifted_index GIỮ LẠI vì engine-2.1 dùng làm cảnh báo dông thật.
export const HOURLY_VARS = [
  // relative_humidity_2m TỪNG BỊ QUÊN: engine đọc nó cho rh2m_valley_night nhưng biến không
  // hề được yêu cầu → luôn NaN, tức nhánh "ẩm sát đất ban đêm >= 92%" của bộ dò bão hoà
  // CHƯA BAO GIỜ chạy trong thực tế. Test không bắt được vì fixture gán thẳng giá trị,
  // không đi qua tầng fetch. (Phát hiện 25/8/2026, ca Suôi Thầu.)
  'temperature_2m', 'dew_point_2m', 'relative_humidity_2m',
  'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'precipitation',
  // wind_speed_700hPa: đỉnh 2.400-3.100m nằm giữa mực 850 và 700; có cả hai mới nội suy
  // được gió tại ĐÚNG cao độ người đứng.
  'wind_speed_925hPa', 'wind_speed_850hPa', 'wind_speed_700hPa',
  // profile tầng: T + RH + cloud cover + geopotential thật cho mọi mực trong PRESSURE_LEVELS
  ...PRESSURE_LEVELS.flatMap(({ p }) => [
    `temperature_${p}hPa`, `relative_humidity_${p}hPa`,
    `cloud_cover_${p}hPa`, `geopotential_height_${p}hPa`,
  ]),
  // biến chẩn đoán (GFS có đủ; model khác trả null → bỏ qua trung thực)
  'boundary_layer_height', 'freezing_level_height', 'lifted_index',
];

// Điểm QUAN SÁT chỉ cần đúng các biến engine thực sự đọc từ nó — trước đây lặp nguyên
// bộ 41 biến ×6 model cho cùng lat/lon (chỉ khác elevation), phí ~38% chi phí phân tích.
export const OBSERVER_VARS = [
  'temperature_2m', 'dew_point_2m', 'cloud_cover_high',
  'wind_speed_850hPa', 'wind_speed_700hPa', 'freezing_level_height',
];

function formatDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * "Hôm nay" theo GIỜ VIỆT NAM (Asia/Ho_Chi_Minh), dạng YYYY-MM-DD.
 * KHÔNG dùng toISOString() cho việc này — nó trả ngày UTC, khiến app lùi 1 ngày
 * trong khung 00:00–07:00 giờ VN (bug người dùng đã gặp thật).
 */
export function vnTodayStr(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
}

/** Cộng/trừ ngày trên chuỗi YYYY-MM-DD, an toàn múi giờ (tính ở UTC giữa trưa). */
export function addDaysStr(dateStr: string, n: number): string {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function computeSunTimes(lat: number, lon: number, dateStr: string): SunTimes {
  const d = new Date(dateStr);
  const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);
  const declination = 0.4093 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81));
  const latRad = (lat * Math.PI) / 180;
  const cosHourAngle = -Math.tan(latRad) * Math.tan(declination);
  const clampedCos = Math.max(-1, Math.min(1, cosHourAngle));
  const hourAngleDeg = (Math.acos(clampedCos) * 180) / Math.PI;
  const b = (2 * Math.PI * (dayOfYear - 81)) / 364;
  const eqTimeMin = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const solarNoonUtcHours = 12 - (lon / 15) - (eqTimeMin / 60);
  const sunriseUtcHours = solarNoonUtcHours - (hourAngleDeg / 15);
  const sunsetUtcHours = solarNoonUtcHours + (hourAngleDeg / 15);
  const localOffset = 7;
  const fmt = (hours: number) => {
    let lh = (hours + localOffset) % 24;
    if (lh < 0) lh += 24;
    const h = Math.floor(lh);
    const m = Math.round((lh - h) * 60);
    const fh = m === 60 ? (h + 1) % 24 : h;
    const fm = m === 60 ? 0 : m;
    return `${fh.toString().padStart(2, '0')}:${fm.toString().padStart(2, '0')}`;
  };
  const sunrise = fmt(sunriseUtcHours);
  const sunset = fmt(sunsetUtcHours);
  return {
    sunrise, sunset,
    goldenHourMorning: `${sunrise} - ${fmt(sunriseUtcHours + 1.5)}`,
    goldenHourEvening: `${fmt(sunsetUtcHours - 0.75)} - ${sunset}`,
  };
}

export function buildSunTimesFromIso(sunriseIso: string, sunsetIso: string): SunTimes {
  const t = (iso: string) => iso.slice(11, 16);
  const shift = (hhmm: string, minutes: number) => {
    const [h, m] = hhmm.split(':').map(Number);
    let total = h * 60 + m + minutes;
    total = ((total % 1440) + 1440) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  };
  const sunrise = t(sunriseIso);
  const sunset = t(sunsetIso);
  return {
    sunrise, sunset,
    goldenHourMorning: `${sunrise} - ${shift(sunrise, 90)}`,
    goldenHourEvening: `${shift(sunset, -45)} - ${sunset}`,
  };
}

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const isNum = (v: unknown): v is number => typeof v === 'number' && !Number.isNaN(v);

// Cache in-memory theo URL (TTL 30 phút) — mô hình toàn cầu cập nhật 6h/lần nên 30 phút là an toàn,
// tránh đập API khi người dùng tra đi tra lại cùng địa điểm trong một phiên.
const FETCH_CACHE = new Map<string, { ts: number; data: any; fetchedAt: number }>();
const CACHE_TTL_MS = 30 * 60 * 1000;

// Theo dõi TUỔI số liệu DỰ BÁO được phục vụ: khi offline/mạng chậm, service worker có thể trả bản
// cũ tới 12h - app phải NÓI THẬT điều đó (g988e: bản cũ đọc header `Date`, trình duyệt không cho đọc).
let oldestFetchedAt: number | null = null;
let servedSavedCopy = false;
export function resetServedAgeTracking(): void { oldestFetchedAt = null; servedSavedCopy = false; }
export function getMaxServedAgeMin(): number {
  return oldestFetchedAt === null ? 0 : Math.max(0, Math.round((Date.now() - oldestFetchedAt) / 60000));
}
export function getServedFreshness(): { fetchedAt: number | null; fromCache: boolean } {
  return { fetchedAt: oldestFetchedAt, fromCache: servedSavedCopy };
}

/**
 * g2f8e (06/12/2026): trước đây fetch không có trần giờ. Điện thoại treo kết nối lúc người dùng rời tab thì
 * vòng quay chạy mãi. Quá trần hoặc đứt mạng thì gọi lại (số lần `retries`); lỗi HTTP thì KHÔNG gọi lại.
 */
export const DATA_TIMEOUT_MS = 25_000;
const OPTIONAL_TIMEOUT_MS = 20_000; // ensemble, không khí: hỏng thì bỏ qua, không gọi lại
export async function fetchWithin<T>(
  url: string, timeoutMs: number, retries: number, read: (res: Response) => Promise<T>,
): Promise<{ res: Response; body: T }> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      return { res, body: await read(res) };   // đọc thân cũng nằm trong trần giờ
    } catch (e: any) {
      if (attempt < retries) continue;
      if (e?.name === 'TimeoutError' || e?.name === 'AbortError') {
        throw new Error(`${new URL(url).hostname} không trả lời sau ${Math.round(timeoutMs / 1000)} giây`);
      }
      throw e;
    }
  }
}

export async function cachedJson(url: string, timeoutMs = DATA_TIMEOUT_MS, retries = 1): Promise<any> {
  // Độ cao địa hình không "cũ đi", chỉ tính tuổi của số liệu thời tiết/không khí
  const track = (fetchedAt: number, saved: boolean) => {
    if (url.includes('/v1/elevation')) return;
    oldestFetchedAt = oldestFetchedAt === null ? fetchedAt : Math.min(oldestFetchedAt, fetchedAt);
    if (saved) servedSavedCopy = true;
  };
  const hit = FETCH_CACHE.get(url);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    track(hit.fetchedAt, false);
    return hit.data;
  }
  const { res, body: data } = await fetchWithin(url, timeoutMs, retries,
    r => (r.ok ? r.json() : r.json().catch(() => null)));
  if (!res.ok) {
    // Kèm lý do Open-Meteo ghi trong thân: giới hạn theo ngày khác hẳn theo phút
    const reason = data?.reason;
    throw new Error(`HTTP ${res.status} từ ${new URL(url).hostname}${reason ? ` (${String(reason).slice(0, 120)})` : ''}`);
  }
  const saved = cachedStampOf(res);
  const fetchedAt = saved ?? Date.now();
  track(fetchedAt, saved !== null);
  // Bản lấy từ đệm service worker thì KHÔNG giữ trong bộ nhớ: có mạng lại, bấm thử lại phải tải mới
  if (saved === null) FETCH_CACHE.set(url, { ts: Date.now(), data, fetchedAt });
  if (FETCH_CACHE.size > 40) {
    const oldest = [...FETCH_CACHE.entries()].sort((a, b) => a[1].ts - b[1].ts)[0];
    if (oldest) FETCH_CACHE.delete(oldest[0]);
  }
  return data;
}

// ---- Cache đáy thung lũng VĨNH VIỄN (địa hình không đổi) — dùng chung với rankingService.
// v2: có VÂN TAY TỌA ĐỘ — sửa tọa độ một điểm trong thư viện là tự đo lại, hết drift ngầm.
const VALLEY_CACHE_KEY = 'cloudhunter_valley_dem_v2';
export interface ValleyCacheEntry { lat: number; lon: number; v: number; src: 'DEM5' | 'DEM9' | 'PROFILE' }

export function readValleyCache(): Record<string, ValleyCacheEntry> {
  try { return JSON.parse(localStorage.getItem(VALLEY_CACHE_KEY) || '{}'); } catch { return {}; }
}

export function getCachedValley(key: string, lat: number, lon: number): number | null {
  const e = readValleyCache()[key];
  if (!e) return null;
  if (Math.abs(e.lat - lat) > 5e-4 || Math.abs(e.lon - lon) > 5e-4) return null; // tọa độ đã đổi
  return e.v;
}

export function setCachedValley(key: string, lat: number, lon: number, v: number, src: ValleyCacheEntry['src']): void {
  try {
    const all = readValleyCache();
    const cur = all[key];
    // DEM9 (9 điểm mẫu, chuẩn hơn) không bị DEM5 đè ngược khi tọa độ không đổi
    if (cur && cur.src === 'DEM9' && src === 'DEM5' &&
        Math.abs(cur.lat - lat) <= 5e-4 && Math.abs(cur.lon - lon) <= 5e-4) return;
    all[key] = { lat, lon, v, src };
    localStorage.setItem(VALLEY_CACHE_KEY, JSON.stringify(all));
  } catch { /* private mode / node — bỏ qua */ }
}

/** Độ cao DEM thật của đúng 1 điểm. */
export async function pointElevation(lat: number, lon: number): Promise<number> {
  const url = `https://api.open-meteo.com/v1/elevation?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}`;
  const data = await cachedJson(url);
  const el = data.elevation?.[0];
  if (typeof el !== 'number') throw new Error('Elevation API không trả dữ liệu');
  return Math.round(el);
}

/**
 * Ước tính độ cao đáy thung lũng quanh đỉnh — dữ liệu THẬT từ DEM (Open-Meteo Elevation API):
 * lấy mẫu 9 điểm trong bán kính ~4km và chọn điểm thấp nhất. Nếu preset có mặt cắt địa hình
 * đã xác thực thì ưu tiên điểm VALLEY thấp nhất trong đó.
 */
export async function estimateValleyElevation(
  lat: number, lon: number, profile?: TerrainPoint[]
): Promise<{ elevation: number; source: 'PROFILE' | 'DEM' }> {
  if (profile && profile.length > 0) {
    const valleys = profile.filter(p => p.type === 'VALLEY').map(p => p.altitude);
    const pool = valleys.length > 0 ? valleys : profile.map(p => p.altitude);
    return { elevation: Math.min(...pool), source: 'PROFILE' };
  }
  const d = 0.035; // ≈ 3.9km
  const lats = [lat, lat + d, lat - d, lat, lat, lat + d * 0.7, lat + d * 0.7, lat - d * 0.7, lat - d * 0.7];
  const lons = [lon, lon, lon, lon + d, lon - d, lon + d * 0.7, lon - d * 0.7, lon + d * 0.7, lon - d * 0.7];
  const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats.map(x => x.toFixed(4)).join(',')}&longitude=${lons.map(x => x.toFixed(4)).join(',')}`;
  const data = await cachedJson(url);
  const els: number[] = (data.elevation || []).filter(isNum);
  if (els.length === 0) throw new Error('Elevation API không trả dữ liệu');
  return { elevation: Math.max(80, Math.round(Math.min(...els))), source: 'DEM' };
}

export interface HourlyBlock {
  time: string[];
  get(varName: string, model: string): number[] | null;
}

export function makeHourlyBlock(hourly: any): HourlyBlock {
  return {
    time: hourly?.time || [],
    get(varName: string, model: string) {
      const arr = hourly?.[`${varName}_${model}`] ?? hourly?.[varName];
      return Array.isArray(arr) ? arr : null;
    },
  };
}

async function fetchPoint(
  lat: number, lon: number, elevation: number, startStr: string, endStr: string,
  varList: string[] = HOURLY_VARS,
) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&elevation=${Math.round(elevation)}` +
    `&hourly=${varList.join(',')}` +
    `&daily=sunrise,sunset&models=${WEATHER_MODELS.join(',')}` +
    `&start_date=${startStr}&end_date=${endStr}&timezone=Asia%2FBangkok`;
  const data = await cachedJson(url);
  if (data.error) throw new Error(`Open-Meteo: ${data.reason || 'lỗi không rõ'}`);
  return data;
}

/** Chỉ số các giờ [hFrom..hTo] của ngày dateStr trong mảng time (giờ địa phương ICT). */
function hourIndices(time: string[], dateStr: string, hFrom: number, hTo: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < time.length; i++) {
    const t = time[i];
    if (!t.startsWith(dateStr)) continue;
    const h = parseInt(t.slice(11, 13), 10);
    if (h >= hFrom && h <= hTo) out.push(i);
  }
  return out;
}

function pick(block: HourlyBlock, varName: string, model: string, idxs: number[]): number[] {
  const arr = block.get(varName, model);
  if (!arr) return [];
  return idxs.map(i => arr[i]).filter(isNum);
}

/**
 * Gộp dữ liệu 1 ngày × 1 mô hình từ 2 điểm (thung lũng + vị trí đứng).
 * Trả null nếu thiếu các biến cốt lõi — engine sẽ coi mô hình đó không có dữ liệu, KHÔNG chèn mặc định.
 */
export function aggregateDayModel(
  valley: HourlyBlock, observer: HourlyBlock, model: string, dateStr: string, prevDateStr: string
): DayModelData | null {
  const dawnIdxV = hourIndices(valley.time, dateStr, 4, 9);
  const coreIdxV = hourIndices(valley.time, dateStr, 5, 7);   // giờ nghịch nhiệt cực đại
  const sixIdxV = hourIndices(valley.time, dateStr, 6, 6);
  const nightIdxV = [...hourIndices(valley.time, prevDateStr, 19, 23), ...hourIndices(valley.time, dateStr, 0, 6)];
  const dawnIdxO = hourIndices(observer.time, dateStr, 4, 9);
  const coreIdxO = hourIndices(observer.time, dateStr, 5, 7);

  const tValley = pick(valley, 'temperature_2m', model, coreIdxV);
  const tdValley = pick(valley, 'dew_point_2m', model, coreIdxV);
  const tObs = pick(observer, 'temperature_2m', model, coreIdxO);
  const tdObs = pick(observer, 'dew_point_2m', model, coreIdxO);
  const t850 = pick(valley, 'temperature_850hPa', model, sixIdxV.length ? sixIdxV : coreIdxV);
  if (tValley.length === 0 || tdValley.length === 0 || t850.length === 0 || tObs.length === 0) return null;

  const t925 = pick(valley, 'temperature_925hPa', model, sixIdxV.length ? sixIdxV : coreIdxV);
  const t700 = pick(valley, 'temperature_700hPa', model, sixIdxV.length ? sixIdxV : coreIdxV);
  const rh925 = pick(valley, 'relative_humidity_925hPa', model, sixIdxV.length ? sixIdxV : coreIdxV);
  const rh850 = pick(valley, 'relative_humidity_850hPa', model, sixIdxV.length ? sixIdxV : coreIdxV);
  const rh700 = pick(valley, 'relative_humidity_700hPa', model, sixIdxV.length ? sixIdxV : coreIdxV);
  const cloudLow = pick(valley, 'cloud_cover_low', model, dawnIdxV);
  const cloudMid = pick(valley, 'cloud_cover_mid', model, dawnIdxV);
  const cloudHighDawn = pick(observer, 'cloud_cover_high', model, dawnIdxO);
  const cloudHighNight = pick(observer, 'cloud_cover_high', model, nightIdxV);
  const precipDawn = pick(valley, 'precipitation', model, dawnIdxV);
  const precipNight = pick(valley, 'precipitation', model, nightIdxV);
  const wind850 = pick(observer, 'wind_speed_850hPa', model, dawnIdxO);
  const wind700 = pick(observer, 'wind_speed_700hPa', model, dawnIdxO);
  const wind925Dawn = pick(valley, 'wind_speed_925hPa', model, dawnIdxV);
  const wind925Night = pick(valley, 'wind_speed_925hPa', model, nightIdxV);
  const rh2mNight = pick(valley, 'relative_humidity_2m', model, nightIdxV);
  const rh2mMorning = pick(valley, 'relative_humidity_2m', model, hourIndices(valley.time, dateStr, 7, 9));
  // Thiếu HẲN mây / mưa / gió thì mô hình đó không có dữ liệu ngày này: gán 0 là bịa "trời quang, khô, lặng gió"
  // (kiểm toán 02/12/2026, N10). Đo cùng ngày trên 6 mô hình x 14 điểm: 0 ca thiếu hẳn khi còn nhiệt độ.
  if ([cloudLow, cloudMid, cloudHighDawn, cloudHighNight, precipDawn, precipNight, wind850, wind925Dawn, wind925Night]
    .some(a => a.length === 0)) return null;

  // Profile tầng lúc ~06h: chỉ đưa vào các mực model này THẬT SỰ có nhiệt độ;
  // độ cao ưu tiên geopotential thật (thay hằng số 925≈760m vốn lệch 20-40m theo ngày)
  const sixOrCore = sixIdxV.length ? sixIdxV : coreIdxV;
  const levels: LevelSample[] = [];
  for (const { p, approxH } of PRESSURE_LEVELS) {
    const t = pick(valley, `temperature_${p}hPa`, model, sixOrCore);
    if (t.length === 0) continue;
    const gph = pick(valley, `geopotential_height_${p}hPa`, model, sixOrCore);
    const rh = pick(valley, `relative_humidity_${p}hPa`, model, sixOrCore);
    const cc = pick(valley, `cloud_cover_${p}hPa`, model, sixOrCore);
    levels.push({
      p,
      h: gph.length ? Math.round(avg(gph)) : approxH,
      hReal: gph.length > 0,
      t: +avg(t).toFixed(1),
      rh: rh.length ? Math.round(avg(rh)) : NaN,
      cc: cc.length ? Math.round(avg(cc)) : NaN,
    });
  }
  const blhNight = pick(valley, 'boundary_layer_height', model, nightIdxV);
  const freezing = pick(observer, 'freezing_level_height', model, coreIdxO);
  const lifted = pick(valley, 'lifted_index', model, coreIdxV);

  return {
    t_valley_dawn: +avg(tValley).toFixed(1),
    td_valley_dawn: +avg(tdValley).toFixed(1),
    t_obs_dawn: +avg(tObs).toFixed(1),
    // KHÔNG chép điểm sương thung lũng lên cho điểm quan sát: hai chỗ chênh nhau cả
    // nghìn mét. Thiếu thì trả NaN để tầng trên hiện N/A (Luật 1: không bịa số).
    td_obs_dawn: tdObs.length ? +avg(tdObs).toFixed(1) : NaN,
    cloud_low_dawn: Math.round(avg(cloudLow)),
    cloud_mid_dawn: Math.round(avg(cloudMid)),
    cloud_high_dawn: Math.round(avg(cloudHighDawn)),
    precip_dawn: +sum(precipDawn).toFixed(1),
    wind850_dawn_max: +Math.max(...wind850).toFixed(1),
    wind925_dawn_max: +Math.max(...wind925Dawn).toFixed(1),
    wind700_dawn_max: wind700.length ? +Math.max(...wind700).toFixed(1) : undefined,
    t925: t925.length ? +avg(t925).toFixed(1) : NaN,
    t850: +avg(t850).toFixed(1),
    t700: t700.length ? +avg(t700).toFixed(1) : NaN,
    rh925: rh925.length ? Math.round(avg(rh925)) : NaN,
    rh850: rh850.length ? Math.round(avg(rh850)) : NaN,
    rh700: rh700.length ? Math.round(avg(rh700)) : NaN,
    cloud_high_night: Math.round(avg(cloudHighNight)),
    wind925_night: +avg(wind925Night).toFixed(1),
    precip_night: +sum(precipNight).toFixed(1),
    rh2m_valley_night: rh2mNight.length ? Math.round(avg(rh2mNight)) : NaN,
    rh2m_valley_morning: rh2mMorning.length ? Math.round(avg(rh2mMorning)) : NaN,
    levels,
    blh_night_min: blhNight.length ? Math.round(Math.min(...blhNight)) : NaN,
    freezing_level: freezing.length ? Math.round(avg(freezing)) : NaN,
    lifted_index: lifted.length ? +avg(lifted).toFixed(1) : NaN,
  };
}

/**
 * Profile mây THEO GIỜ × TẦNG cho biểu đồ "time × altitude": cửa sổ 12h hôm trước → 12h
 * ngày dự báo (bao trọn pha bức xạ đêm + bình minh + tan mây buổi trưa).
 * Chọn model có NHIỀU TẦNG cloud cover nhất (ICON/GFS đủ 7 mực); không model nào có ≥3
 * tầng → trả undefined, KHÔNG vẽ biểu đồ bịa.
 */
export function buildHourlyProfile(
  valley: HourlyBlock, dateStr: string, prevDateStr: string
): HourlyLevelProfile | undefined {
  const idxs = [
    ...hourIndices(valley.time, prevDateStr, 12, 23),
    ...hourIndices(valley.time, dateStr, 0, 12),
  ];
  if (idxs.length < 12) return undefined;
  let best: HourlyLevelProfile | undefined;
  for (const model of ['icon_seamless', 'gfs_seamless', 'ukmo_seamless', 'ecmwf_ifs025', 'jma_seamless']) {
    const levels: { p: number; h: number; hReal: boolean }[] = [];
    const cc: (number | null)[][] = [];
    for (const { p, approxH } of PRESSURE_LEVELS) {
      const arr = valley.get(`cloud_cover_${p}hPa`, model);
      if (!arr || !idxs.some(i => isNum(arr[i]))) continue;
      const gph = valley.get(`geopotential_height_${p}hPa`, model);
      const hVal = gph && isNum(gph[idxs[0]]) ? Math.round(gph[idxs[0]]) : approxH;
      levels.push({ p, h: hVal, hReal: !!(gph && isNum(gph[idxs[0]])) });
      cc.push(idxs.map(i => (isNum(arr[i]) ? arr[i] : null)));
    }
    if (levels.length >= 3 && (!best || levels.length > best.levels.length)) {
      best = { model, times: idxs.map(i => valley.time[i]), levels, cc };
    }
  }
  return best;
}

/**
 * Tổ hợp 51 kịch bản ECMWF (ensemble-api, đã kiểm chứng phủ VN với biến surface):
 * mỗi ngày tính phân bố % mây thấp bình minh (4-9h) qua các kịch bản → xác suất
 * biển mây CÓ CƠ SỞ VẬT LÝ thay vì chỉ so 4 model. Best-effort: lỗi → {} (không chặn app).
 */
export async function fetchEnsembleDays(
  lat: number, lon: number, valleyElev: number, startStr: string, endStr: string
): Promise<Record<string, EnsembleDay>> {
  const url =
    `https://ensemble-api.open-meteo.com/v1/ensemble?latitude=${lat}&longitude=${lon}` +
    `&elevation=${Math.round(valleyElev)}&hourly=cloud_cover_low,precipitation` +
    `&models=ecmwf_ifs025&start_date=${startStr}&end_date=${endStr}&timezone=Asia%2FBangkok`;
  const data = await cachedJson(url, OPTIONAL_TIMEOUT_MS, 0);
  const hourly = data?.hourly;
  const time: string[] = hourly?.time || [];
  // control (không hậu tố) + member01..member50
  const cloudKeys = Object.keys(hourly || {}).filter(k => /^cloud_cover_low(_member\d+)?$/.test(k));
  const out: Record<string, EnsembleDay> = {};
  for (let dStr = startStr; dStr <= endStr; dStr = addDaysStr(dStr, 1)) {
    const idxs = hourIndices(time, dStr, 4, 9);
    if (idxs.length === 0) continue;
    const means: number[] = [];
    let rainy = 0, rainMembers = 0;
    for (const key of cloudKeys) {
      const arr = hourly[key];
      if (!Array.isArray(arr)) continue;
      const vals = idxs.map(i => arr[i]).filter(isNum);
      if (vals.length === 0) continue;
      means.push(avg(vals));
      const pArr = hourly[key.replace('cloud_cover_low', 'precipitation')];
      if (Array.isArray(pArr)) {
        const pv = idxs.map(i => pArr[i]).filter(isNum);
        if (pv.length) { rainMembers++; if (sum(pv) > 0.3) rainy++; }
      }
    }
    if (means.length < 10) continue; // quá ít kịch bản → bỏ ngày này, không bịa xác suất
    means.sort((a, b) => a - b);
    const q = (p: number) => Math.round(means[Math.min(means.length - 1, Math.floor(p * means.length))]);
    out[dStr] = {
      members: means.length,
      probCloudSea: Math.round((100 * means.filter(m => m >= 40).length) / means.length),
      probRain: rainMembers ? Math.round((100 * rainy) / rainMembers) : 0,
      p10: q(0.10), p50: q(0.50), p90: q(0.90),
    };
  }
  return out;
}

/**
 * Chất lượng không khí (CAMS qua Air Quality API) cho khung bình minh 4-9h — dùng cho
 * chỉ số "cháy mây": khí quyển quá đục (AOD/bụi mịn cao) làm mặt trời mọc bị xỉn màu,
 * quá sạch thì màu trong trẻo. Best-effort: lỗi → {} (app vẫn chạy đủ, không bịa).
 */
export interface AirQualityDay { aod: number; pm25: number }

export async function fetchAirQualityDays(
  lat: number, lon: number, startStr: string, endStr: string
): Promise<Record<string, AirQualityDay>> {
  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
    `&hourly=aerosol_optical_depth,pm2_5&start_date=${startStr}&end_date=${endStr}&timezone=Asia%2FBangkok`;
  const data = await cachedJson(url, OPTIONAL_TIMEOUT_MS, 0);
  const time: string[] = data?.hourly?.time || [];
  const aodArr = data?.hourly?.aerosol_optical_depth;
  const pmArr = data?.hourly?.pm2_5;
  const out: Record<string, AirQualityDay> = {};
  if (!Array.isArray(aodArr)) return out;
  for (let dStr = startStr; dStr <= endStr; dStr = addDaysStr(dStr, 1)) {
    const idxs = hourIndices(time, dStr, 4, 9);
    const aod = idxs.map(i => aodArr[i]).filter(isNum);
    const pm = Array.isArray(pmArr) ? idxs.map(i => pmArr[i]).filter(isNum) : [];
    if (aod.length === 0) continue;
    out[dStr] = { aod: +avg(aod).toFixed(2), pm25: pm.length ? Math.round(avg(pm)) : NaN };
  }
  return out;
}

/** Nhãn tin cậy theo khoảng cách dự báo. */
export function qualityForDaysAhead(daysAhead: number, pastDays: number = APP_PAST_DAYS): DataQuality {
  if (daysAhead < -pastDays || daysAhead > 15) return 'NO_DATA';
  if (daysAhead <= 3) return 'FORECAST';
  return 'UNCERTAIN';
}

/**
 * Cửa sổ QUÁ KHỨ của app: 2 ngày. Đủ cho người dùng ("hôm qua thế nào?") mà không kéo dài
 * thời gian tải.
 *
 * Nhưng Open-Meteo giữ tới ~92 ngày, và `scripts/hindcast.ts` — công cụ CHÍNH để soi lại một
 * ngày đã trượt — trước đây dùng chung con số 2 này nên **im lặng trả NO_DATA cho mọi ngày cũ
 * hơn 48 giờ** (phát hiện 28/8/2026: 3 báo cáo thực địa đầu tiên không còn soi lại được, dù
 * API vẫn trả đủ dữ liệu cho cả 6 mô hình). Vòng kiểm chứng mà tự mất trí nhớ sau hai ngày
 * thì không kiểm chứng được gì. Nay hindcast truyền pastDays lớn hơn.
 */
export const APP_PAST_DAYS = 2;
export const API_MAX_PAST_DAYS = 90;

export async function fetchMountainWeather(
  mountainKey: string | null,
  locationName: string,
  startDate: string,
  endDate: string,
  lat?: number,
  lon?: number,
  observerAlt?: number,
  profile?: TerrainPoint[],
  pastDays: number = APP_PAST_DAYS,
): Promise<WeatherPackage> {
  let mt: MountainInfo;
  if (mountainKey && MOUNTAIN_DB[mountainKey]) {
    mt = MOUNTAIN_DB[mountainKey];
  } else if (lat !== undefined && lon !== undefined && lat !== 0 && lon !== 0) {
    if (!observerAlt) throw new Error(`Chưa có độ cao chỗ đứng cho "${locationName}" - nhập độ cao rồi phân tích lại, app không đoán.`);
    mt = { name: locationName, lat, lon, elevation: observerAlt, zone: 'A_CLOUD_TRAP' };
  } else {
    // Trung thực: không có tọa độ thì báo lỗi rõ ràng, KHÔNG âm thầm dùng tọa độ mặc định
    throw new Error(`Không có tọa độ cho "${locationName}" — vui lòng chọn địa điểm từ gợi ý hoặc kiểm tra lại tên.`);
  }

  resetServedAgeTracking();

  // Đáy thung lũng: profile xác thực > cache vĩnh viễn (có thể do xếp hạng vừa đo — KHÔNG
  // đo lại, tránh 429 ở luồng "xếp hạng → bấm điểm", lỗi audit vòng 2) > DEM 9 điểm mới
  let valleyRes: { elevation: number; source: 'PROFILE' | 'DEM' } | null = null;
  if (!(profile && profile.length > 0) && mountainKey) {
    const cached = getCachedValley(mountainKey, mt.lat, mt.lon);
    if (cached !== null) valleyRes = { elevation: cached, source: 'DEM' };
  }
  if (!valleyRes) {
    valleyRes = await estimateValleyElevation(mt.lat, mt.lon, profile);
    if (mountainKey && valleyRes.source === 'DEM') {
      setCachedValley(mountainKey, mt.lat, mt.lon, valleyRes.elevation, 'DEM9');
    }
  }
  const { elevation: valleyElevation, source: valleySource } = valleyRes;
  const obsElev = observerAlt || mt.elevation;

  // Phạm vi ngày người dùng yêu cầu
  const reqStart = new Date(startDate + 'T00:00:00');
  const reqEnd = new Date(endDate + 'T00:00:00');
  // Mốc "hôm nay" neo theo giờ Việt Nam (địa bàn của app), không theo múi giờ thiết bị
  const today = new Date(vnTodayStr() + 'T00:00:00');

  // Phạm vi API hợp lệ: [hôm nay − pastDays, hôm nay + 15]; lùi thêm 1 ngày để có cửa sổ đêm-trước
  const apiMin = addDays(today, -Math.max(0, Math.min(API_MAX_PAST_DAYS, pastDays)));
  const apiMax = addDays(today, 15);
  let apiStart = reqStart < apiMin ? apiMin : reqStart;
  let apiEnd = reqEnd > apiMax ? apiMax : reqEnd;
  const hasApiRange = apiStart <= apiEnd;

  let valleyBlock: HourlyBlock | null = null;
  let obsBlock: HourlyBlock | null = null;
  let dailyData: any = null;
  let ensembleDays: Record<string, EnsembleDay> = {};
  let airDays: Record<string, AirQualityDay> = {};
  if (hasApiRange) {
    const qStart = formatDateStr(addDays(apiStart, -1)); // -1 ngày cho cửa sổ đêm
    const qEnd = formatDateStr(apiEnd);
    const [valleyData, obsData, ens, air] = await Promise.all([
      fetchPoint(mt.lat, mt.lon, valleyElevation, qStart, qEnd),
      fetchPoint(mt.lat, mt.lon, obsElev, qStart, qEnd, OBSERVER_VARS),
      // ensemble/không khí là best-effort: lỗi thì bỏ qua (app vẫn đầy đủ), không bịa
      fetchEnsembleDays(mt.lat, mt.lon, valleyElevation, formatDateStr(apiStart), qEnd)
        .catch(err => {
          console.warn('[WeatherService] fetchEnsembleDays hỏng (bỏ qua, app vẫn chạy):', err?.message || err);
          return {} as Record<string, EnsembleDay>;
        }),
      fetchAirQualityDays(mt.lat, mt.lon, formatDateStr(apiStart), qEnd)
        .catch(err => {
          console.warn('[WeatherService] fetchAirQualityDays hỏng (bỏ qua, app vẫn chạy):', err?.message || err);
          return {} as Record<string, AirQualityDay>;
        }),
    ]);
    airDays = air;
    valleyBlock = makeHourlyBlock(valleyData.hourly);
    obsBlock = makeHourlyBlock(obsData.hourly);
    dailyData = obsData.daily || valleyData.daily || null;
    ensembleDays = ens;
  }

  const days: DayData[] = [];
  for (let d = new Date(reqStart); d <= reqEnd; d = addDays(d, 1)) {
    const dateStr = formatDateStr(d);
    const prevStr = formatDateStr(addDays(d, -1));
    const daysAhead = Math.round((d.getTime() - today.getTime()) / 86400000);
    const quality = qualityForDaysAhead(daysAhead, pastDays);

    // Sunrise/sunset: ưu tiên số liệu API (chính xác hơn phép xấp xỉ)
    let sunTimes = computeSunTimes(mt.lat, mt.lon, dateStr);
    if (dailyData?.time) {
      const di = (dailyData.time as string[]).indexOf(dateStr);
      if (di >= 0) {
        for (const m of WEATHER_MODELS) {
          const sr = dailyData[`sunrise_${m}`]?.[di] ?? dailyData['sunrise']?.[di];
          const ss = dailyData[`sunset_${m}`]?.[di] ?? dailyData['sunset']?.[di];
          if (sr && ss) { sunTimes = buildSunTimesFromIso(sr, ss); break; }
        }
      }
    }

    const models: Partial<Record<WeatherModelId, DayModelData>> = {};
    if (quality !== 'NO_DATA' && valleyBlock && obsBlock) {
      for (const m of WEATHER_MODELS) {
        const agg = aggregateDayModel(valleyBlock, obsBlock, m, dateStr, prevStr);
        if (agg) models[m] = agg;
      }
    }
    // Có nhãn quality nhưng không mô hình nào có dữ liệu → hạ xuống NO_DATA (trung thực)
    const effQuality: DataQuality = Object.keys(models).length === 0 ? 'NO_DATA' : quality;
    const hourly_profile = effQuality !== 'NO_DATA' && valleyBlock
      ? buildHourlyProfile(valleyBlock, dateStr, prevStr)
      : undefined;
    days.push({
      date: dateStr, quality: effQuality, daysAhead, models, sun_times: sunTimes,
      hourly_profile, ensemble: effQuality !== 'NO_DATA' ? ensembleDays[dateStr] : undefined,
      air: effQuality !== 'NO_DATA' ? airDays[dateStr] : undefined,
    });
  }

  return {
    mountainInfo: { ...mt, elevation: obsElev },
    valleyElevation,
    valleySource,
    days,
    modelsCompared: WEATHER_MODELS.map(m => MODEL_LABELS[m]),
    servedAgeMin: getMaxServedAgeMin(),
    fetchedAt: getServedFreshness().fetchedAt ?? undefined,
    fromSavedCopy: getServedFreshness().fromCache,
  };
}
