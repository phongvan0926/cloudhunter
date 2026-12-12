// Dòng "nhìn nhanh" (g1df0/gd21a, 12/12/2026): ba con số rạng sáng người đi tự tra được trên app thời tiết.
// CHỈ HIỂN THỊ, đọc lại số engine đã tính; không vào điểm/trạng thái/đáng đi. Thiếu số thì nói "chưa có", không đoán.
import type { TechnicalIndices } from '../types';

export interface GlanceItem { key: 'rain' | 'cloudLow' | 'spread'; label: string; value: string }

const num = (s: string | undefined): number | null => {
  const m = /-?\d+(?:\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0]) : null;
};

export function quickGlance(t: TechnicalIndices, probRain?: number | null): GlanceItem[] {
  const rain = Number.isFinite(t.precip_dawn_mm) ? `${t.precip_dawn_mm} mm` : 'chưa có';
  const rainFull = rain !== 'chưa có' && typeof probRain === 'number' ? `${rain} · ${probRain}% kịch bản` : rain;
  const low = Number.isFinite(t.cloud_low_pct) ? `${Math.round(t.cloud_low_pct as number)}%` : 'chưa có';
  const tv = num(t.T_valley), td = num(t.Td_valley);
  const spread = tv !== null && td !== null && /\d/.test(t.Td_valley) ? `${(tv - td).toFixed(1)}°C` : 'chưa có';
  return [
    { key: 'rain', label: 'Mưa 04-09h', value: rainFull },
    { key: 'cloudLow', label: 'Mây thấp', value: low },
    { key: 'spread', label: 'Nhiệt - điểm sương (đáy thung lũng)', value: spread },
  ];
}
