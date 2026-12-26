/**
 * trialVote - dòng "Thử nghiệm" theo luật U cạnh kết luận chính (phiếu g5f6b, anh Phong duyệt 26/12/2026).
 *
 * CHỈ để hiển thị: không vào điểm, trạng thái, đáng đi, thứ hạng, lời AI. Luật U chưa đạt thước đo (gc154), vòng 2 vẫn
 * phải chấm; trượt thì gỡ bằng MỘT công tắc: `enabled` trong data/trial-vote-flag.json.
 * Đầu vào phải y như lúc chấm = bảng xếp hạng: 3 mô hình, dữ liệu ở đáy thung lũng, chỗ đứng = độ cao thư viện.
 * Trang kết quả dùng 6 mô hình và khối riêng ở chỗ đứng, nên KHÔNG lấy trạng thái của trang đó đưa vào luật U.
 */
import flag from '../data/trial-vote-flag.json';
import { MOUNTAIN_DB } from '../constants/mountains';
import { combineModels, LEVEL_HEIGHTS, scoreOneModel } from './cloudScoreEngine';
import { cachedStampOf } from './freshness';
import { addDaysStr, aggregateDayModel, DayModelData, fetchWithin, HOURLY_VARS, makeHourlyBlock, WeatherModelId } from './weatherService';
import { topVote, TOP_VOTE_MODELS } from './worthRule';

/** Nơi khai DUY NHẤT: mã điểm -> đáy thung lũng (m) đã dùng khi chấm (data/valley-dem-seed.json).
 *  Chỉ gồm điểm Fansipan/Tà Xùa có nhãn trong data/holdout/gc154-labels.json; Phu Sa Phìn, Sa Mu là núi khác. */
export const TRIAL_SPOTS: Readonly<Record<string, number>> = { FANSIPAN: 1900, TA_XUA_SON_LA: 700 };
export const TRIAL_ENABLED: boolean = flag.enabled === true;
/** Gió dự báo ở chỗ đứng trên mức này thì thêm lời nhắc (số tham chiếu trong phiếu, chỉ để hiển thị). */
export const TRIAL_WIND_KMH = 35;
/** Chọn chỗ đứng khác độ cao đã chấm quá mức này thì luật U không nói gì về chỗ đó. */
export const TRIAL_ALT_TOLERANCE_M = 50;

export interface TrialNote { key: string; date: string; wind: number; windy: boolean }

/** Nhãn của buổi này được ghi khi app đã có dòng thử nghiệm (người ghi có thể đã thấy luật U). */
export function underTrial(key: string, date: string, f: { tuBuoiSang: string; denBuoiSang: string | null } = flag): boolean {
  return key in TRIAL_SPOTS && date >= f.tuBuoiSang && (f.denBuoiSang === null || date <= f.denBuoiSang);
}

/** Ngày cần hỏi luật U, hoặc null khi không được hiện: sai điểm, sai chỗ đứng, kết quả không có sáng mai, đã tắt. */
export function trialDate(
  key: string | undefined, standing: number | undefined, dates: string[],
  enabled = TRIAL_ENABLED, now: Date = new Date(),
): string | null {
  if (!enabled || !key || !(key in TRIAL_SPOTS) || typeof standing !== 'number') return null;
  if (Math.abs(standing - MOUNTAIN_DB[key].elevation) > TRIAL_ALT_TOLERANCE_M) return null;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now);
  const tomorrow = addDaysStr(today, 1);
  return dates.includes(tomorrow) ? tomorrow : null;
}

export function trialUrl(key: string, date: string): string {
  const m = MOUNTAIN_DB[key];
  return 'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${m.lat.toFixed(4)}&longitude=${m.lon.toFixed(4)}&elevation=${TRIAL_SPOTS[key]}` +
    `&hourly=${HOURLY_VARS.join(',')}&models=${TOP_VOTE_MODELS.join(',')}` +
    `&start_date=${addDaysStr(date, -1)}&end_date=${date}&timezone=Asia%2FBangkok`;
}

/** Gió lớn nhất 04-09h ở độ cao đứng, cùng cách nội suy 850-700 hPa của engine. */
export function windAt(m: DayModelData, alt: number): number | null {
  const lo = m.wind850_dawn_max, hi = m.wind700_dawn_max;
  if (!Number.isFinite(lo) || typeof hi !== 'number' || !Number.isFinite(hi)) return null;
  const h = (p: number, d: number) => m.levels?.find(l => l.p === p)?.h ?? d;
  const h850 = h(850, LEVEL_HEIGHTS.p850), h700 = h(700, LEVEL_HEIGHTS.p700);
  if (h700 <= h850) return null;
  return lo + Math.max(0, Math.min(1, (alt - h850) / (h700 - h850))) * (hi - lo);
}

/** Đầu vào của luật U cho một điểm; null khi thiếu bất kỳ mô hình nào. */
export function trialInput(key: string, date: string, hourly: any) {
  const m = MOUNTAIN_DB[key], block = makeHourlyBlock(hourly);
  const ctx = { valleyElevation: TRIAL_SPOTS[key], observerAlt: m.elevation, zone: m.zone, lat: m.lat };
  const aggs = TOP_VOTE_MODELS.map(model => aggregateDayModel(block, block, model as WeatherModelId, date, addDaysStr(date, -1)));
  if (aggs.some(a => !a)) return null;
  const per = aggs.map((a, i) => scoreOneModel(TOP_VOTE_MODELS[i] as WeatherModelId, a!, ctx, date));
  return { aggs: aggs as DayModelData[], vote: { status: combineModels(per).status, observerAlt: m.elevation,
    perModel: per.map(x => ({ model: x.model, cloudTop: x.cloudTop })) } };
}

/** Chỉ trả về khi luật U báo nên đi VÀ đủ dữ liệu. null = không hiện gì (không có nghĩa là không có mây). */
export function trialNote(key: string, date: string, hourly: any): TrialNote | null {
  if (!(key in TRIAL_SPOTS) || !hourly?.time) return null;
  const x = trialInput(key, date, hourly);
  if (!x || !topVote(x.vote).ok) return null;
  const winds = x.aggs.map(a => windAt(a, x.vote.observerAlt));
  if (winds.some(w => w === null)) return null;   // không biết gió thì không khuyên thiếu lời nhắc
  const wind = Math.max(...(winds as number[]));   // mô hình báo gió mạnh nhất: nhắc thừa hơn nhắc thiếu
  return { key, date, wind: Math.round(wind), windy: wind > TRIAL_WIND_KMH };
}

export async function fetchTrialNote(key: string, date: string): Promise<TrialNote | null> {
  const { res, body } = await fetchWithin(trialUrl(key, date), 25_000, 1, r => (r.ok ? r.json() : Promise.resolve(null)));
  // Bản service worker cất từ trước không phải dự báo mới nhất: coi như thiếu dữ liệu
  if (!res.ok || cachedStampOf(res) !== null) return null;
  return trialNote(key, date, (Array.isArray(body) ? body[0] : body)?.hourly);
}
