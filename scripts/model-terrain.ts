/**
 * model-terrain.ts - hai phép biến đổi THỬ NGHIỆM cho đợt "mặt đất mô hình" (g8962). Engine KHÔNG dùng tệp này.
 * `ground` = độ cao mặt đất của ô lưới mô hình; mực áp suất thấp hơn nó là số ngoại suy trong lòng đất mô hình.
 */
import type { DayModelData } from '../services/weatherService';

const sorted = (m: DayModelData) => [...(m.levels ?? [])].sort((a, b) => a.h - b.h);
/** Cùng tiêu chuẩn "mực có mây" của estimateCloudTop. */
const cloudy = (l: { rh: number; cc: number }) => (Number.isFinite(l.cc) && l.cc >= 45) || (Number.isFinite(l.rh) && l.rh >= 80);

/** N0: bỏ các mực nằm dưới mặt đất mô hình. */
export function dropUnderground(m: DayModelData, ground: number, _valley?: number): DayModelData {
  return { ...m, levels: sorted(m).filter(l => l.h >= ground) };
}

/**
 * N1: như N0, và nếu mực đầu tiên trên đất mô hình có mây thì cả lớp mây liền từ đó là lớp SÁT ĐẤT của mô hình:
 * giữ nguyên bề dày tính từ mặt đất, đặt lại lên đáy thung lũng thật. Chỉ khi đất mô hình cao hơn đáy thật; các mực trên lớp mây giữ nguyên.
 */
export function terrainFollowing(m: DayModelData, ground: number, valley: number): DayModelData {
  const lv = dropUnderground(m, ground).levels!;
  if (ground <= valley) return { ...m, levels: lv };
  let inLayer = true;
  return { ...m, levels: lv.map(l => { inLayer = inLayer && cloudy(l); return inLayer ? { ...l, h: valley + (l.h - ground) } : l; }) };
}
