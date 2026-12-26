import React, { useEffect, useState } from 'react';
import { fetchWideSea, loadWideSpots, topWideSpots, WIDE_SEA, WIDE_SEA_FAR_DAYS, type WideSeaDay, type WideSeaForecast, type WideSpotsFile } from '../services/wideSea';
import { friendlyError } from '../services/errorText';
import { ageText, OLD_AFTER_MS } from '../services/freshness';
import { addDaysStr, vnTodayStr } from '../services/weatherService';
import { nextDawnDate } from '../services/dawn';

const weekday = (d: string) => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(`${d}T12:00:00+07:00`).getUTCDay()];
const dm = (d: string) => `${+d.slice(8, 10)}/${+d.slice(5, 7)}`;

/** Thẻ THỬ NGHIỆM đầu trang chủ (g7967). Chỉ hiển thị: không đụng điểm/trạng thái/đáng đi. */
export const WideSeaCard: React.FC = () => {
  const [data, setData] = useState<WideSeaForecast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [spots, setSpots] = useState<WideSpotsFile | null>(null);

  useEffect(() => {
    let alive = true;
    setError(null);
    const first = nextDawnDate();
    fetchWideSea(Array.from({ length: 7 }, (_, i) => addDaysStr(first, i)))
      .then(d => { if (alive) setData(d); })
      .catch(e => { if (alive) setError(friendlyError(String(e?.message ?? e))?.text ?? 'Chưa tải được dự báo biển mây diện rộng.'); });
    return () => { alive = false; };
  }, [attempt]);

  useEffect(() => { if (data?.days.some(d => d.state === 'ON')) loadWideSpots().then(setSpots); }, [data]);

  const today = vnTodayStr();
  const farFrom = addDaysStr(today, WIDE_SEA_FAR_DAYS + 1);
  const on = data?.days.filter(d => d.state === 'ON') ?? [];
  const near = on.filter(d => d.date < farFrom);
  const far = on.filter(d => d.date >= farFrom);
  const list = (a: WideSeaDay[]) => a.map(d => `${weekday(d.date)} ${dm(d.date)}`).join(', ');
  const missing = data?.days.filter(d => d.state === 'NO_DATA').length ?? 0;
  const picked: WideSeaDay | undefined = data?.days.find(d => d.date === open);
  const old = !!data && Date.now() - data.fetchedAt > OLD_AFTER_MS;

  const headline = !data ? 'Đang xem 7 sáng tới...'
    : near.length ? `Có tín hiệu: ${list(near)}`
    : missing === data.days.length ? 'Chưa có dữ liệu cho 7 sáng tới'
    : data.days.some(d => d.date < farFrom && d.state === 'NO_DATA') ? 'Các sáng gần chưa đủ dữ liệu'
    : 'Mấy sáng gần chưa thấy tín hiệu';

  return (
    <section data-testid="wide-sea" aria-label="Biển mây diện rộng (thử nghiệm)"
      className={`max-w-xl mx-auto mb-3 rounded-2xl border p-3 ${near.length ? 'border-cyan-400/60 bg-cyan-950/60' : 'border-slate-700 bg-slate-900/70'}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-100">☁️ Biển mây diện rộng</h2>
        <span className="shrink-0 rounded-full border border-amber-500/50 px-2 py-0.5 text-[11px] font-bold text-amber-300">Thử nghiệm</span>
      </div>
      <p data-testid="wide-sea-headline" className={`mt-1 text-sm ${near.length ? 'font-bold text-cyan-200' : 'text-slate-300'}`}>
        {error ? '' : headline}
      </p>
      {!error && far.length > 0 && <p data-testid="wide-sea-far" className="text-xs text-slate-400">Xa hơn, còn hay đổi: {list(far)}</p>}
      {error && (
        <div role="alert" className="text-xs text-amber-200">
          <p>{error}</p>
          <button onClick={() => setAttempt(a => a + 1)} className="mt-2 min-h-11 rounded-xl border border-slate-600 px-4 font-bold text-white">🔄 Thử lại</button>
        </div>
      )}
      {data && !error && (
        <>
          <div className="mt-2 grid grid-cols-7 gap-1">
            {data.days.map(d => (
              <button key={d.date} onClick={() => setOpen(o => (o === d.date ? null : d.date))} aria-expanded={open === d.date}
                aria-label={`Sáng ${dm(d.date)}: ${d.state === 'ON' ? 'có tín hiệu' : d.state === 'OFF' ? 'không thấy tín hiệu' : 'chưa có dữ liệu'}`}
                data-state={d.state}
                className={`min-h-14 rounded-lg border text-center leading-tight ${d.state !== 'ON' ? 'border-slate-700 bg-slate-950/50 text-slate-400' : d.date < farFrom ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100' : 'border-dashed border-cyan-700 text-cyan-300'} ${open === d.date ? 'ring-2 ring-slate-300' : ''}`}>
                <span className="block text-[11px] font-bold">{weekday(d.date)}</span>
                <span className="block font-mono text-[11px]">{dm(d.date)}</span>
                <span className="block text-sm" aria-hidden="true">{d.state === 'ON' ? '☁️' : d.state === 'OFF' ? '·' : '?'}</span>
              </button>
            ))}
          </div>
          {picked && (
            <p data-testid="wide-sea-detail" className="mt-2 text-xs text-slate-300">
              Sáng {dm(picked.date)}, trung bình 4 vùng núi lúc 2-6h:{' '}
              {picked.state === 'NO_DATA' ? 'chưa đủ dữ liệu nên không kết luận.'
                : `mây thấp ${picked.low}% (cần từ ${WIDE_SEA.lowMin}%), độ ẩm tầng 3 km ${picked.rh700}% (cần dưới ${WIDE_SEA.rh700Max}%).`}
              {picked.date >= farFrom && ' Còn xa ngày, dự báo hay đổi.'}
            </p>
          )}
          {near.length > 0 && spots && (
            <div data-testid="wide-sea-spots" className="mt-2 text-xs text-slate-300">
              <p className="font-bold text-cyan-200">Ngày diện rộng, điểm nào hay có biển mây nhất</p>
              <ul className="mt-1 grid grid-cols-1 gap-0.5">
                {topWideSpots(spots).map(x => (
                  <li key={x.key} className="flex justify-between gap-2"><span>{x.name} <span className="text-slate-500">({x.alt} m)</span></span><span className="font-mono">{x.sea}/{x.n} ngày</span></li>
                ))}
              </ul>
              <p className="mt-1 text-slate-400">Đếm trên {spots.wideDays} ngày diện rộng thật ({dm(spots.dateRange[0])} đến {dm(spots.dateRange[1])}), điểm đo bằng vệ tinh nên toàn điểm cao. Điểm thấp, dễ đi như Hang Kia hay Long Cốc chưa đủ số liệu để xếp. Chỉ là thống kê quá khứ, mở bảng xếp hạng để xem dự báo từng điểm.</p>
            </div>
          )}
          <details className="mt-1 text-xs text-slate-400">
            <summary className="min-h-11 flex items-center cursor-pointer">Cách đọc và độ tin cậy</summary>
            <p>Tìm sáng giống sáng 05/12/2026: dưới thấp phủ mây ở nhiều vùng núi (Sa Pa, Mù Cang Chải, Mộc Châu, Hà Giang), tầng trên 3 km khô nên dễ có nắng.</p>
            <p className="mt-1"><b className="text-amber-300">Đã chấm 26/12/2026, chưa hơn ngày thường:</b> trong các ngày mới có đủ người báo, 6/10 sáng có tín hiệu là ngày diện rộng, còn sáng không có tín hiệu là 8/11. Vì vậy chỉ nên xem cho biết. Không thấy tín hiệu KHÔNG có nghĩa là không có mây: nhiều ngày đẹp thuộc kiểu khác. Không đổi điểm số hay lời khuyên đáng đi; hãy mở bảng xếp hạng để chọn điểm.</p>
            <p className={`mt-1 ${data.fromCache || old ? 'text-amber-300' : ''}`}>Nguồn Open-Meteo (mô hình ECMWF), tải {ageText(Date.now() - data.fetchedAt)}{data.fromCache ? ', đang xem bản đã lưu trong máy' : ''}.</p>
          </details>
        </>
      )}
    </section>
  );
};
