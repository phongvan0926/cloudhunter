/**
 * rankingService — "Đêm nay đi đâu săn mây?": chấm điểm rạng sáng NGÀY MAI cho toàn bộ
 * thư viện điểm đã xác thực trong 1 call Open-Meteo batch (đã kiểm chứng API nhận danh
 * sách latitude/longitude/elevation, trả JSON array đúng thứ tự).
 *
 * Trung thực dữ liệu:
 *  - Đây là XẾP HẠNG NHANH: 3 mô hình (GFS+ICON+UKMO), điểm dữ liệu tại tọa độ điểm săn mây
 *    với &elevation= ĐÁY THUNG LŨNG (nơi biển mây hình thành) — đúng vật lý của engine.
 *  - Đáy thung lũng: ưu tiên profile VALLEY đã xác thực (join theo TOKEN chuẩn hóa tên —
 *    so tên nguyên văn từng lệch 2 điểm), rồi cache chung cloudhunter_valley_dem_v2
 *    (CÓ vân tay tọa độ, dùng chung với phân tích đầy đủ), cuối cùng mới đo DEM 5 điểm.
 *  - KẾT QUẢ XẾP HẠNG cache 30 phút theo ngày đích — đóng/mở panel không nã lại API
 *    (1 lần xếp hạng ≈ 600+ call quy đổi, từng vượt hạn mức phút của Open-Meteo).
 *  - Điểm nào thiếu dữ liệu thì bị loại khỏi bảng, không chèn số mặc định.
 */
import { capWatchOf, type CapWatch } from './capWatch';
import { cachedStampOf } from './freshness';
import { AGY_GATE_ENABLED, gatedWorth } from './agyGateFlag';
import { agyGateColumn, type AgyGateColumn } from './agyGate';
import { MOUNTAIN_DB } from '../constants/mountains';
import { NORTHWEST_PEAKS } from '../constants';
import {
  addDaysStr, aggregateDayModel, makeHourlyBlock, WeatherModelId, HOURLY_VARS, type DayModelData,
  getCachedValley, setCachedValley, fetchWithin } from './weatherService';
import { scoreOneModel, combineModels, isWorthGoing, climateRegion, ENGINE_VERSION } from './cloudScoreEngine';
import { StatusCode } from '../types';

const RANK_MODELS: WeatherModelId[] = ['gfs_seamless', 'icon_seamless', 'ukmo_seamless'];
// Dùng CÙNG bộ 41 biến với phân tích đầy đủ: GFS/ICON/UKMO chính là 3 model có đủ profile
// 7 tầng → vật lý xếp hạng giống hệt bản đầy đủ, chỉ còn khác 3 vs 6 model.
// (Đo 19/8: bộ 16 biến cũ lệch điểm max 11/100 vì thiếu profile — đã nâng lên 41 biến.)
const RANK_VARS = HOURLY_VARS;

export interface SpotRank {
  key: string;
  name: string;
  lat: number;
  lon: number;
  elevation: number;    // độ cao điểm đứng (đỉnh) trong thư viện
  valleyElev: number;   // đáy thung lũng ước tính DEM
  zone: string;
  score: number;
  status: StatusCode;
  agreement: number;    // % các mô hình xếp hạng đồng thuận trạng thái
  cloudTop: number | null;   // trung vị mặt mây trong nhóm kết luận thắng (m ASL)
  deltaH: number | null;     // elevation − cloudTop; >0 = đứng trên mặt mây
  worthGoing: boolean;       // engine-2.8: xem isWorthGoing — KHÔNG suy từ score. Cờ cổng agy bật (g2448): đã qua cổng
  worthGoingBase?: boolean;  // quyết định CloudHunter TRƯỚC cổng agy (chỉ có khi cờ bật; để chấm tiếp)
  agyGate?: AgyGateColumn;   // cột BÓNG phiếu gd355: chỉ ghi vào bản chụp, KHÔNG ảnh hưởng điểm/đáng đi/thứ hạng
  rhMorn?: number | null;    // g61ca: trung vị (các mô hình) % ẩm 2m đáy thung lũng 07-09h; CHỈ ghi bản chụp, không vào điểm/trạng thái/đáng đi
  capWatch?: CapWatch;       // cờ theo dõi 'giống 14/11' - không ảnh hưởng điểm; optional vì cache cũ
  /**
   * Kết quả TỪNG mô hình, để về sau chấm được mô hình nào đúng trên các ngày đã kiểm chứng.
   * Cần vì ngày 23-24/8/2026 tại Tà Xùa cho thấy các mô hình bất đồng tận gốc: chỉ GFS
   * phân giải được lớp mây nông bị nhốt dưới nắp nghịch nhiệt, còn ICON/UKMO đặt mặt mây
   * lên trên đầu người đứng. Không có thống kê theo mô hình thì không thể biết nên tin ai.
   */
  perModel: { model: string; score: number; status: StatusCode; cloudTop: number | null }[];
}

/** Bảng nào dựng từ bản đã lưu trong máy (service worker trả khi mạng mất/chậm) -> giờ tải của bản đó. */
const SAVED_COPY = new WeakMap<object, number>();
export function savedCopyAt(result: object): number | null { return SAVED_COPY.get(result) ?? null; }

/** Trung vị % ẩm 07-09h qua các mô hình có số; không mô hình nào có thì null (không gán 0). */
export function medianRh(aggs: Record<string, { rh2m_valley_morning?: number }>): number | null {
  const v = Object.values(aggs).map(a => a.rh2m_valley_morning).filter((x): x is number => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return Math.round(v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2);
}

const BULK_TIMEOUT_MS = 60_000; // gói xếp hạng cả thư viện nặng hơn tra một điểm
async function fetchJson(url: string): Promise<any> {
  let res: Response, text: string;
  try { ({ res, body: text } = await fetchWithin(url, BULK_TIMEOUT_MS, 1, r => r.text())); } catch (e: any) {
    // 13/11/2026: chỉ thấy "fetch failed" nên không biết DNS/TLS/hết giờ; kèm nguyên nhân gốc để chẩn đoán.
    const c = e?.cause; const why = c ? ` (${c.code || c.name || ''} ${c.message || ''})`.replace(/\s+/g, ' ') : '';
    throw new Error(`${e?.message || 'fetch lỗi'} khi gọi ${new URL(url).hostname}${why}`);
  }
  if (!res.ok) {
    // 04/12/2026: kèm lý do Open-Meteo ghi trong thân (429 theo phút, theo giờ hay theo ngày), thiếu thì thôi.
    let reason = '';
    try { reason = JSON.parse(text)?.reason || ''; } catch { /* thân không phải JSON */ }
    throw new Error(`HTTP ${res.status} từ ${new URL(url).hostname}${reason ? ` (${String(reason).slice(0, 120)})` : ''}`);
  }
  // Đo 08/10/2026: Open-Meteo trả HTTP 200 mà thân là chữ "Unexpected…", res.json() chết với
  // `Unexpected token 'U'` — không ai đọc ra đó là lỗi phía máy chủ, và vòng chụp mất ngày 09/10.
  const saved = cachedStampOf(res);
  let data: any;
  try { data = JSON.parse(text); } catch {
    throw new Error(`${new URL(url).hostname} trả HTTP ${res.status} nhưng KHÔNG phải JSON: "${text.slice(0, 80)}"`);
  }
  if (data && !Array.isArray(data) && data.error) throw new Error(`Open-Meteo: ${data.reason || 'lỗi không rõ'}`);
  if (saved !== null && data && typeof data === 'object') SAVED_COPY.set(data, saved);
  return data;
}

/** Chuẩn hóa tên thành tập token (bỏ dấu, bỏ ngoặc) — join preset bền hơn so nguyên văn. */
function nameTokens(name: string): string[] {
  return name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase()
    .replace(/[()]/g, ' ').split(/[^a-z0-9]+/).filter(t => t.length > 1).sort();
}
export function sameSpotName(a: string, b: string): boolean {
  const ta = nameTokens(a), tb = nameTokens(b);
  if (ta.join('|') === tb.join('|')) return true;
  // một bên là tập con của bên kia (vd "Hang Kia - Pà Cò" ⊂ "Hang Kia - Pà Cò (Thung Mài)")
  const [small, big] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  return small.length >= 2 && small.every(t => big.includes(t));
}

/**
 * Đáy thung lũng cho TOÀN BỘ thư viện: preset VALLEY xác thực → cache chung v2 (vân tay
 * tọa độ) → DEM 5 điểm mẫu (~3km, lấy min) chỉ cho điểm còn thiếu.
 */
export async function valleyElevationsForAll(
  onProgress?: (msg: string) => void
): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  const missing: [string, (typeof MOUNTAIN_DB)[string]][] = [];
  for (const [key, mt] of Object.entries(MOUNTAIN_DB)) {
    const cached = getCachedValley(key, mt.lat, mt.lon);
    if (cached !== null) { out[key] = cached; continue; }
    const preset = NORTHWEST_PEAKS.find(p => p.elevation_profile?.length && sameSpotName(p.name, mt.name));
    const valleys = (preset?.elevation_profile || []).filter(p => p.type === 'VALLEY').map(p => p.altitude);
    if (valleys.length > 0) {
      out[key] = Math.max(80, Math.min(...valleys));
      setCachedValley(key, mt.lat, mt.lon, out[key], 'PROFILE');
      continue;
    }
    missing.push([key, mt]);
  }
  if (missing.length > 0) {
    onProgress?.(`Đo đáy thung lũng ${missing.length} điểm từ DEM (chỉ lần đầu)...`);
    const d = 0.03; // ≈ 3.3km
    const coords = missing.flatMap(([key, mt]) => ([
      [mt.lat, mt.lon], [mt.lat + d, mt.lon], [mt.lat - d, mt.lon], [mt.lat, mt.lon + d], [mt.lat, mt.lon - d],
    ] as [number, number][]).map(([lat, lon]) => ({ key, lat, lon })));
    const mins: Record<string, number> = {};
    for (let i = 0; i < coords.length; i += 100) {
      const chunk = coords.slice(i, i + 100);
      const url = `https://api.open-meteo.com/v1/elevation?latitude=${chunk.map(c => c.lat.toFixed(4)).join(',')}&longitude=${chunk.map(c => c.lon.toFixed(4)).join(',')}`;
      const data = await fetchJson(url);
      const els: unknown[] = data.elevation || [];
      chunk.forEach((c, j) => {
        const el = els[j];
        if (typeof el === 'number' && !Number.isNaN(el)) {
          mins[c.key] = typeof mins[c.key] === 'number' ? Math.min(mins[c.key], Math.round(el)) : Math.round(el);
        }
      });
    }
    for (const [key, mt] of missing) {
      if (typeof mins[key] === 'number') {
        out[key] = Math.max(80, mins[key]);
        setCachedValley(key, mt.lat, mt.lon, out[key], 'DEM5');
      }
    }
  }
  return out;
}

/** Xếp hạng toàn thư viện cho rạng sáng targetDate (YYYY-MM-DD). */
// Cache kết quả xếp hạng 30 phút — model toàn cầu cập nhật 6h/lần, đóng/mở panel không nã lại API
let RANK_CACHE: { targetDate: string; ts: number; results: SpotRank[] } | null = null;
const RANK_CACHE_TTL_MS = 30 * 60 * 1000;

/**
 * Cache xếp hạng cũng ghi xuống localStorage — trước đây chỉ nằm trong biến module nên MỌI
 * lần tải lại trang (đổi bản app, mở lại tab, tuột mạng rồi vào lại) đều nã lại API cho cả
 * thư viện. Khoá gồm ENGINE_VERSION: engine mới thì cache cũ tự hết hiệu lực, không bao giờ
 * hiện điểm của phiên bản trước.
 */
const RANK_LS_KEY = 'ch-rank-cache-v1';

function loadRankCache(targetDate: string): SpotRank[] | null {
  try {
    const raw = localStorage.getItem(RANK_LS_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    if (c.targetDate !== targetDate || c.engine !== ENGINE_VERSION || (c.gate === true) !== AGY_GATE_ENABLED) return null;   // cờ cổng agy đổi thì bộ đệm cũ hết hiệu lực
    if (Date.now() - c.ts >= RANK_CACHE_TTL_MS) return null;
    return Array.isArray(c.results) && c.results.length ? c.results : null;
  } catch { return null; }
}

function saveRankCache(targetDate: string, results: SpotRank[]): void {
  try {
    localStorage.setItem(RANK_LS_KEY, JSON.stringify({
      targetDate, engine: ENGINE_VERSION, gate: AGY_GATE_ENABLED, ts: Date.now(), results,
    }));
  } catch { /* hết quota / chế độ riêng tư → bỏ qua, chỉ mất tiện lợi */ }
}

// ───── Lưu lịch sử bảng xếp hạng (phiếu g1a01, 14/11/2026) ─────
// Cache 30 phút ở trên chỉ để đỡ tốn API. Lịch sử này để XEM LẠI: sau một sáng đẹp như 14/11, mở lại
// xem tối hôm trước app đã xếp hạng gì, không phải gọi API, không bị tính lại bằng dữ liệu mới.
// Lưu mỗi ngày rạng sáng một bản (bản mới nhất của ngày đó), tối đa RANK_ARCHIVE_MAX ngày, bỏ perModel cho nhẹ.
export const RANK_ARCHIVE_KEY = 'ch-rank-archive-v1';
export const RANK_ARCHIVE_MAX = 14;
export interface RankArchiveEntry { targetDate: string; savedAt: string; engine: string; results: SpotRank[] }

/** Thuần (test được): chèn bản mới lên đầu, thay bản cũ cùng ngày, cắt còn `max` ngày. */
export function mergeRankArchive(list: RankArchiveEntry[], entry: RankArchiveEntry, max = RANK_ARCHIVE_MAX): RankArchiveEntry[] {
  return [entry, ...list.filter(e => e.targetDate !== entry.targetDate)].slice(0, max);
}

function readRankArchive(): RankArchiveEntry[] {
  try {
    const all = JSON.parse(localStorage.getItem(RANK_ARCHIVE_KEY) || '[]');
    return Array.isArray(all) ? all.filter(e => e && e.targetDate && Array.isArray(e.results)) : [];
  } catch { return []; }
}

export function archiveRanking(targetDate: string, results: SpotRank[]): void {
  const entry: RankArchiveEntry = {
    targetDate, savedAt: new Date().toISOString(), engine: ENGINE_VERSION,
    results: results.map(({ perModel, agyGate, ...r }) => r as SpotRank),
  };
  let next = mergeRankArchive(readRankArchive(), entry);
  // Hết chỗ localStorage thì bỏ dần bản cũ nhất, không làm hỏng việc xếp hạng.
  while (next.length) {
    try { localStorage.setItem(RANK_ARCHIVE_KEY, JSON.stringify(next)); return; }
    catch { next = next.slice(0, -1); }
  }
}

export function listRankArchive(): RankArchiveEntry[] {
  return readRankArchive();
}

export async function rankSpotsForDawn(
  targetDate: string,
  onProgress?: (msg: string) => void,
  opts?: { shadow?: boolean; gateEnabled?: boolean },   // gd355: chỉ script chụp bản chụp bật; app (trình duyệt) không tính cổng bóng
): Promise<SpotRank[]> {
  if (RANK_CACHE && RANK_CACHE.targetDate === targetDate && Date.now() - RANK_CACHE.ts < RANK_CACHE_TTL_MS) {
    return RANK_CACHE.results;
  }
  const persisted = loadRankCache(targetDate);
  if (persisted) {
    RANK_CACHE = { targetDate, ts: Date.now(), results: persisted };
    return persisted;
  }
  // Điểm chưa xác minh được toạ độ thì KHÔNG đưa vào bảng xếp hạng: một toạ độ lệch 15km
  // vẫn trả về đủ số liệu "hợp lý" nhưng của nơi khác — sai âm thầm, người dùng không thể biết.
  const spots = Object.entries(MOUNTAIN_DB).filter(([, m]) => !m.needsReview);
  // Rào chắn vật lý: người đứng phải CAO HƠN đáy thung lũng, nếu không thì "biển mây dưới
  // chân" là vô nghĩa. Phát hiện 24/8/2026: Bản Hang Đá ghi đứng 1.020m trong khi đáy thung
  // lũng Mường Hoa đã xác thực là 1.300m — chấm điểm cho tổ hợp đó chỉ ra số vô nghĩa.
  //
  // Ngưỡng CHỈ chặn cái bất khả thi (đứng ngang/dưới đáy), KHÔNG đòi chênh lệch lớn: nhiều
  // điểm săn mây thật nằm ở địa hình thoải — Linh Quy Pháp Ấn, Măng Đen, đồi chè Cầu Đất
  // chỉ cao hơn xung quanh 120-170m mà biển mây vẫn dày. Đặt 250m thì loại oan hết nhóm này.
  const MIN_GAP_M = 80;
  const valleys = await valleyElevationsForAll(onProgress);
  const inconsistent = spots.filter(([k, m]) =>
    typeof valleys[k] === 'number' && valleys[k] > m.elevation - MIN_GAP_M);
  if (inconsistent.length > 0) {
    onProgress?.(`Bỏ ${inconsistent.length} điểm có dữ liệu độ cao mâu thuẫn: `
      + inconsistent.map(([, m]) => m.name).join(', '));
  }
  const bad = new Set(inconsistent.map(([k]) => k));
  const usable = spots.filter(([k]) => typeof valleys[k] === 'number' && !bad.has(k));
  if (usable.length === 0) throw new Error('Không đo được độ cao thung lũng từ DEM — kiểm tra kết nối mạng.');

  onProgress?.(`Tải dự báo GFS+ICON+UKMO cho ${usable.length} điểm (1 call batch)...`);
  const prevDate = addDaysStr(targetDate, -1);
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${usable.map(([, m]) => m.lat.toFixed(4)).join(',')}` +
    `&longitude=${usable.map(([, m]) => m.lon.toFixed(4)).join(',')}` +
    `&elevation=${usable.map(([k]) => Math.round(valleys[k])).join(',')}` +
    `&hourly=${RANK_VARS.join(',')}&models=${RANK_MODELS.join(',')}` +
    `&start_date=${prevDate}&end_date=${targetDate}&timezone=Asia%2FBangkok`;
  const data = await fetchJson(url);
  const arr: any[] = Array.isArray(data) ? data : [data];

  const results: SpotRank[] = [];
  usable.forEach(([key, mt], i) => {
    const loc = arr[i];
    if (!loc?.hourly) return; // điểm này thiếu dữ liệu → loại, không bịa
    const block = makeHourlyBlock(loc.hourly);
    const ctx = { valleyElevation: Math.round(valleys[key]), observerAlt: mt.elevation, zone: mt.zone, lat: mt.lat };
    const per = [];
    const aggs: Record<string, DayModelData> = {};
    for (const model of RANK_MODELS) {
      const agg = aggregateDayModel(block, block, model, targetDate, prevDate);
      if (agg) { per.push(scoreOneModel(model, agg, ctx, targetDate)); aggs[model] = agg; }
    }
    if (per.length === 0) return;
    const c = combineModels(per);
    const deltaH = c.cloudTop !== null ? mt.elevation - c.cloudTop : null;
    const gateOn = opts?.gateEnabled ?? AGY_GATE_ENABLED;
    const baseWorth = isWorthGoing({ status: c.status, agreement: c.agreement, deltaH });
    const gate = (opts?.shadow || gateOn) ? agyGateColumn(block, RANK_MODELS, targetDate, { observerAlt: mt.elevation, valleyElev: Math.round(valleys[key]) }) : undefined;
    results.push({
      key, name: mt.name, lat: mt.lat, lon: mt.lon, elevation: mt.elevation,
      valleyElev: Math.round(valleys[key]), zone: mt.zone,
      score: c.score, status: c.status, agreement: c.agreement,
      cloudTop: c.cloudTop, deltaH,
      worthGoing: gatedWorth(baseWorth, gate, gateOn),
      worthGoingBase: gateOn ? baseWorth : undefined,
      capWatch: capWatchOf(aggs),
      rhMorn: medianRh(aggs),
      agyGate: gate,
      perModel: per.map(x => ({ model: x.model, score: x.score, status: x.status, cloudTop: x.cloudTop })),
    });
  });

  // Đáng đi lên đầu; trong mỗi nhóm điểm mới quyết định thứ tự (điểm chỉ để XẾP, không để CHỌN).
  results.sort((a, b) => Number(b.worthGoing) - Number(a.worthGoing) || b.score - a.score);
  const saved = SAVED_COPY.get(data);
  if (saved !== undefined) {   // bản cũ: gắn dấu, không cất 30 phút / không ghi lịch sử như bảng vừa tính
    SAVED_COPY.set(results, saved);
    return results;
  }
  RANK_CACHE = { targetDate, ts: Date.now(), results };
  saveRankCache(targetDate, results);
  archiveRanking(targetDate, results);
  return results;
}


// ───────────────────────── Tuần tới (7 rạng sáng) cho miền Bắc ─────────────────────────

export interface WeekDay {
  date: string;
  leadDays: number;          // số ngày từ hôm nay tới rạng sáng đó; càng xa càng kém tin
  score: number;
  status: StatusCode;
  agreement: number;
  deltaH: number | null;
  worthGoing: boolean;
  capWatch?: CapWatch;
  /** BÓNG 6 mô hình (chỉ có trong bản chụp `snapshot-week`, gf1b7 27/11/2026): KHÔNG hiển thị, KHÔNG
   *  đổi score/status/worthGoing ở trên (các trường đó luôn tính từ đúng RANK_MODELS như app). */
  shadow?: WeekShadow;
}
export interface WeekShadow {
  models: string[];
  score: number; status: StatusCode; agreement: number; deltaH: number | null; worthGoing: boolean;
  perModel: Record<string, { score: number; status: StatusCode; cloudTop: number | null }>;
}
/** Bộ mô hình của bóng: 3 mô hình của bảng + ECMWF IFS, JMA, AIFS (cùng 6 mô hình phân tích đầy đủ). */
export const WEEK_SHADOW_MODELS: WeatherModelId[] = [...RANK_MODELS, 'ecmwf_ifs025', 'jma_seamless', 'ecmwf_aifs025_single'];
export interface WeekRow {
  key: string; name: string; elevation: number; zone: string;
  days: WeekDay[];
  worthDays: number;         // số rạng sáng "đáng đi" trong cửa sổ
}

/** Dự báo xa hơn 3 ngày là UNCERTAIN theo qualityForDaysAhead; giữ đúng ranh giới đó. */
export const WEEK_CONFIDENT_LEAD_DAYS = 3;

const WEEK_LS_KEY = 'ch-week-cache-v1';
let WEEK_CACHE: { sig: string; ts: number; rows: WeekRow[] } | null = null;

/**
 * Chấm N rạng sáng liên tiếp cho các điểm MIỀN BẮC bằng CHÍNH engine + 3 mô hình của bảng
 * "đêm nay". Một call duy nhất phủ cả cửa sổ (Open-Meteo tính hạn ngạch theo số điểm, không theo
 * số ngày). KHÔNG sinh xác suất: đồng thuận giữa 3 mô hình chỉ là độ nhất quán, không phải tần
 * suất thực; độ tin giảm theo ngày dự báo và vòng kiểm chứng mới chỉ có bản chụp trước ~1 ngày.
 */
export async function rankSpotsForWeek(
  today: string, dates: string[], onProgress?: (msg: string) => void
): Promise<WeekRow[]> {
  const sig = `${ENGINE_VERSION}|${today}|${dates.join(',')}`;
  if (WEEK_CACHE && WEEK_CACHE.sig === sig && Date.now() - WEEK_CACHE.ts < RANK_CACHE_TTL_MS) return WEEK_CACHE.rows;
  try {
    const c = JSON.parse(localStorage.getItem(WEEK_LS_KEY) || 'null');
    if (c && c.sig === sig && Date.now() - c.ts < RANK_CACHE_TTL_MS && Array.isArray(c.rows) && c.rows.length) {
      WEEK_CACHE = c; return c.rows;
    }
  } catch { /* bỏ qua */ }

  const rows = await computeWeekRows(today, dates, RANK_MODELS, onProgress);
  WEEK_CACHE = { sig, ts: Date.now(), rows };
  try { localStorage.setItem(WEEK_LS_KEY, JSON.stringify(WEEK_CACHE)); } catch { /* hết quota */ }
  return rows;
}

/** Bản chụp tuần KÈM bóng 6 mô hình (chỉ script `snapshot-week` gọi). Một call 6 mô hình; các trường
 *  hiển thị tính từ đúng RANK_MODELS trong cùng mẻ dữ liệu nên trùng bảng app (test `week-shadow`). */
export function rankSpotsForWeekWithShadow(today: string, dates: string[], onProgress?: (msg: string) => void) {
  return computeWeekRows(today, dates, WEEK_SHADOW_MODELS, onProgress);
}

/** Chấm một điểm × các rạng sáng từ khối hourly đã tải. `fetched` có thể RỘNG hơn RANK_MODELS (bóng). */
export function weekDaysFromBlock(
  block: ReturnType<typeof makeHourlyBlock>, fetched: WeatherModelId[], dates: string[], today: string,
  mt: { elevation: number; zone: any; lat: number }, valley: number,
): WeekDay[] {
  const ctx = { valleyElevation: Math.round(valley), observerAlt: mt.elevation, zone: mt.zone, lat: mt.lat };
  const days: WeekDay[] = [];
  for (const d of dates) {
    const all: ReturnType<typeof scoreOneModel>[] = [];
    const aggs: Record<string, DayModelData> = {};
    for (const model of fetched) {
      const agg = aggregateDayModel(block, block, model, d, addDaysStr(d, -1));
      if (agg) { all.push(scoreOneModel(model, agg, ctx, d)); if (RANK_MODELS.includes(model)) aggs[model] = agg; }
    }
    const per = all.filter(p => RANK_MODELS.includes(p.model));
    if (!per.length) continue;   // ngày thiếu dữ liệu thì để trống, không bịa
    const c = combineModels(per);
    const deltaH = c.cloudTop !== null ? mt.elevation - c.cloudTop : null;
    const day: WeekDay = {
      date: d, leadDays: Math.round((Date.parse(d) - Date.parse(today)) / 86400000),
      score: c.score, status: c.status, agreement: c.agreement, deltaH,
      worthGoing: isWorthGoing({ status: c.status, agreement: c.agreement, deltaH }),
      capWatch: capWatchOf(aggs),
    };
    if (fetched.some(m => !RANK_MODELS.includes(m))) {
      const sh = combineModels(all);
      const sdh = sh.cloudTop !== null ? mt.elevation - sh.cloudTop : null;
      day.shadow = {
        models: all.map(p => p.model), score: sh.score, status: sh.status, agreement: sh.agreement, deltaH: sdh,
        worthGoing: isWorthGoing({ status: sh.status, agreement: sh.agreement, deltaH: sdh }),
        perModel: Object.fromEntries(all.map(p => [p.model, { score: p.score, status: p.status, cloudTop: p.cloudTop }])),
      };
    }
    days.push(day);
  }
  return days;
}

async function computeWeekRows(
  today: string, dates: string[], models: WeatherModelId[], onProgress?: (msg: string) => void
): Promise<WeekRow[]> {
  const MIN_GAP_M = 80;
  const spots = Object.entries(MOUNTAIN_DB).filter(([, m]) => !m.needsReview && climateRegion(m.lat) === 'NORTH');
  const valleys = await valleyElevationsForAll(onProgress);
  const usable = spots.filter(([k, m]) => typeof valleys[k] === 'number' && valleys[k] <= m.elevation - MIN_GAP_M);
  if (!usable.length) throw new Error('Không đo được độ cao thung lũng từ DEM - kiểm tra kết nối mạng.');
  onProgress?.(`Tải dự báo ${dates.length} ngày cho ${usable.length} điểm miền Bắc (1 call)...`);
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${usable.map(([, m]) => m.lat.toFixed(4)).join(',')}` +
    `&longitude=${usable.map(([, m]) => m.lon.toFixed(4)).join(',')}` +
    `&elevation=${usable.map(([k]) => Math.round(valleys[k])).join(',')}` +
    `&hourly=${RANK_VARS.join(',')}&models=${models.join(',')}` +
    `&start_date=${addDaysStr(dates[0], -1)}&end_date=${dates[dates.length - 1]}&timezone=Asia%2FBangkok`;
  const data = await fetchJson(url);
  const arr: any[] = Array.isArray(data) ? data : [data];

  const rows: WeekRow[] = [];
  usable.forEach(([key, mt], i) => {
    const loc = arr[i];
    if (!loc?.hourly) return;
    const days = weekDaysFromBlock(makeHourlyBlock(loc.hourly), models, dates, today, mt, valleys[key]);
    if (days.length) rows.push({ key, name: mt.name, elevation: mt.elevation, zone: mt.zone, days, worthDays: days.filter(x => x.worthGoing).length });
  });
  rows.sort((a, b) => b.worthDays - a.worthDays || Math.max(...b.days.map(x => x.score)) - Math.max(...a.days.map(x => x.score)));
  const saved = SAVED_COPY.get(data);
  if (saved !== undefined) SAVED_COPY.set(rows, saved);
  return rows;
}
