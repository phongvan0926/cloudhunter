// Mốc giờ "buổi sáng săn mây" và câu chữ theo mốc đó (kiểm toán 02/12/2026: N4, V1). Thuần, test được.
import { StatusCode } from '../types';
import { verdictOf } from './cloudScoreEngine';

const vnParts = (now: Date) => ({
  date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now),
  hour: Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hourCycle: 'h23' }).format(now)),
});
const nextDay = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** Trước 4h sáng giờ VN thì "rạng sáng tới" là sáng HÔM NAY, từ 4h trở đi là sáng mai. */
export function nextDawnDate(now: Date = new Date()): string {
  const { date, hour } = vnParts(now);
  return hour < 4 ? date : nextDay(date);
}

/** Cửa sổ biển mây là trước 9h (trùng cửa sổ 04-09h của engine): quá giờ đó thì không khuyên đi sáng hôm nay nữa. */
export function dawnStillAhead(dateStr: string, now: Date = new Date()): boolean {
  const { date, hour } = vnParts(now);
  return dateStr > date || (dateStr === date && hour < 9);
}

/** "Tạm được" chỉ dành cho ngày engine kết luận CÓ mây dưới chân; mưa/gió/mù/quang không được tô vàng nhờ điểm. */
export function isNearMiss(day: { worth_going?: boolean; score: number; status_code: StatusCode }): boolean {
  return !day.worth_going && day.score >= 45 && verdictOf(day.status_code) === 'SEA';
}

export type WaypointTone = 'above' | 'edge' | 'inside' | 'blocked';
/** Câu cho khối mô phỏng độ cao: biên ±200m, và không hứa biển mây khi trạng thái ngày không có biển mây. */
export function waypointNote(
  alt: number, label: string, cloudTop: number, status: StatusCode, statusText: string,
): { tone: WaypointTone; text: string } {
  const dh = alt - cloudTop;
  const rel = `Mặt mây ước tính ${cloudTop}m, ${label} ${alt}m (ΔH=${dh > 0 ? '+' : ''}${dh}m)`;
  const v = verdictOf(status);
  if (v === 'BLOCKED') return { tone: 'blocked', text: `${rel} ➔ Ngày này "${statusText}": đổi độ cao đứng không cứu được buổi sáng.` };
  if (dh < -200) return { tone: 'inside', text: `${rel} ➔ Chìm trong mây, nên di chuyển lên điểm cao hơn.` };
  if (dh <= 200) return { tone: 'edge', text: `${rel} ➔ Đang ở ranh giới mặt mây, lúc quang lúc mù.` };
  if (v !== 'SEA') return { tone: 'blocked', text: `${rel} ➔ Cao hơn mặt mây ước tính, nhưng ngày này "${statusText}" nên chưa chắc có biển mây.` };
  return { tone: 'above', text: `${rel} ➔ Đứng trên mặt mây.` };
}
