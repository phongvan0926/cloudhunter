import React, { useEffect, useState } from 'react';
import { fetchWithin } from '../services/weatherService';

/**
 * AccuracyCompare - "App đoán đúng tới đâu": luật đang chạy và cách mới trên cùng tập ngày để riêng (phiếu gc154).
 * Mọi con số đọc từ public/accuracy/compare-v1.json do scripts/holdout-compare.ts sinh; không gõ kết quả bằng tay ở đây.
 */
interface Dem { co: number; khong: number; bat: number; sot: number; nham: number; dungKhong: number; nen: number | null }
interface Spot { key: string; name: string; soNgay: number; cu: Dem; moi: Dem }
export interface CompareFile {
  rieng: { tu: string; den: string; ngayCoNhan: number; nhan: number; nguoiDi: number; facebook: number; cu: Dem; moi: Dem;
    khoang90: { bat: { lo: number; hi: number } }; spots: Spot[] };
  tieuChi: { id: string; text: string; ok: boolean; detail: string }[];
  dat: boolean;
}

/** Ít buổi hơn mức này thì không tách riêng từng điểm. */
export const MIN_SPOT_DAYS = 5;
const pct = (x: number | null) => (x === null ? 'chưa đo được' : `${Math.round(x * 100)}%`);
const dm = (d: string) => `${+d.slice(8, 10)}/${+d.slice(5, 7)}`;
export const rightOf = (c: Dem) => `${pct((c.bat + c.dungKhong) / (c.co + c.khong))} (${c.bat + c.dungKhong}/${c.co + c.khong})`;

const Rows: React.FC<{ cu: Dem; moi: Dem; hints?: boolean }> = ({ cu, moi, hints }) => {
  const rows: [string, string, string, string][] = [
    ['Đoán đúng', 'tính cả buổi có lẫn buổi không', rightOf(cu), rightOf(moi)],
    ['Báo hụt', 'có biển mây mà app không khuyên đi', `${cu.sot}/${cu.co}`, `${moi.sot}/${moi.co}`],
    ['Báo nhầm', 'app khuyên đi mà không có biển mây', cu.khong ? `${cu.nham}/${cu.khong}` : 'chưa đo được', moi.khong ? `${moi.nham}/${moi.khong}` : 'chưa đo được'],
    ['Khuyên đi ngày thường', 'cùng điểm, những ngày không ai báo có biển mây', pct(cu.nen), pct(moi.nen)],
  ];
  return (
    <table className="mt-1 w-full text-xs">
      <thead><tr className="text-slate-400">
        <td className="pb-1" /><th scope="col" className="pb-1 px-1 text-right font-normal">Đang dùng</th><th scope="col" className="pb-1 pl-1 text-right font-normal">Cách mới</th>
      </tr></thead>
      <tbody>{rows.map(([label, hint, a, b]) => (
        <tr key={label} className="border-t border-slate-700/60 align-top">
          <th scope="row" className="py-1.5 pr-2 text-left font-semibold text-slate-200">{label}{hints && <span className="block text-[11px] font-normal text-slate-400">{hint}</span>}</th>
          <td className="py-1.5 px-1 text-right tabular-nums text-slate-200">{a}</td>
          <td className="py-1.5 pl-1 text-right tabular-nums text-cyan-200">{b}</td>
        </tr>))}
      </tbody>
    </table>
  );
};

export const AccuracyView: React.FC<{ data: CompareFile }> = ({ data }) => {
  const r = data.rieng, { cu, moi } = r, k = r.khoang90.bat;
  const spots = r.spots.filter(s => s.soNgay >= MIN_SPOT_DAYS), few = r.spots.length - spots.length;
  return (
    <>
      <p className="mt-2 font-semibold text-slate-100" data-testid="accuracy-verdict">
        {data.dat ? 'Cách mới đạt mọi điều kiện đặt ra trước khi chấm.'
          : `App vẫn dùng cách cũ. Cách mới bắt được ${moi.bat}/${moi.co} buổi có biển mây, cách cũ chỉ ${cu.bat}/${cu.co}, nhưng cách mới chưa đạt đủ điều kiện đặt ra trước khi chấm.`}
      </p>
      <p className="mt-2 text-xs text-slate-300">
        Chấm trên {r.nhan} buổi trong {r.ngayCoNhan} ngày, từ {dm(r.tu)} đến {dm(r.den)}/{r.den.slice(0, 4)}: {r.nguoiDi} buổi do người đi báo, {r.facebook} buổi từ bài Facebook.
        Không ngày nào trong số này được dùng để nghĩ ra cách mới. Dự báo đem chấm là bản app đã lưu trước 4 giờ sáng hôm đó.
      </p>
      <div className="mt-3" data-testid="accuracy-table"><Rows cu={cu} moi={moi} hints /></div>
      <p className="mt-2 text-xs text-slate-300">
        Số buổi còn ít nên kết quả có thể xê dịch: cách mới bắt thêm khoảng {pct(k.lo)} đến {pct(k.hi)} số buổi có biển mây (khoảng tin cậy 90%).
      </p>

      <h4 className="mt-4 font-bold text-slate-100">Vì sao chưa đổi</h4>
      <ul className="mt-1 list-disc pl-5 text-xs text-slate-300 space-y-1" data-testid="accuracy-why">
        {data.tieuChi.filter(t => !t.ok).map(t => <li key={t.id}>Chưa đạt điều kiện "{t.text}": {t.detail}.</li>)}
        <li>
          Người đi hầu như chỉ báo buổi có biển mây: {cu.co} buổi có, {cu.khong} buổi không. Một app lúc nào cũng khuyên đi sẽ "đúng" {pct(cu.co / (cu.co + cu.khong))},
          nên đừng chỉ nhìn dòng đoán đúng. Dòng "khuyên đi ngày thường" càng cao thì lời khuyên càng ít giá trị.
        </li>
      </ul>

      <h4 className="mt-4 font-bold text-slate-100">Cần thêm gì để đổi</h4>
      <p className="mt-1 text-xs text-slate-300">
        Cần báo cáo của những buổi lên tới nơi mà không thấy biển mây, nhất là ở ngoài Fansipan. Có thêm 10 buổi không và 30 buổi có, tính từ 27/12/2026,
        thì cách mới được chấm lại một lần, sớm nhất 15/1/2027. Bạn vừa đi về mà không thấy mây, hãy gửi ngày và tên điểm theo địa chỉ liên hệ ở cuối trang.
      </p>

      <h4 className="mt-4 font-bold text-slate-100">Từng điểm có từ {MIN_SPOT_DAYS} buổi trở lên</h4>
      <div data-testid="accuracy-spots">
        {spots.map(s => (
          <div key={s.key} className="mt-3">
            <p className="text-xs font-bold text-sky-200">{s.name}</p>
            <p className="text-[11px] text-slate-400">{s.cu.co} buổi có, {s.cu.khong ? `${s.cu.khong} buổi không` : 'chưa ai báo buổi không có nên chưa đo được báo nhầm'}</p>
            <Rows cu={s.cu} moi={s.moi} />
          </div>
        ))}
      </div>
      {few > 0 && <p className="mt-3 text-xs text-slate-400">{few} điểm khác có dưới {MIN_SPOT_DAYS} buổi, chỉ tính vào bảng chung.</p>}

      <details className="mt-2 text-xs text-slate-300">
        <summary className="min-h-11 flex items-center cursor-pointer font-semibold text-sky-300">Hai cách khác nhau chỗ nào</summary>
        <p><b>Đang dùng:</b> không khuyên đi khi gió có thể thổi tan mây, khi chỗ đứng có thể nằm trong mây, hoặc khi dưới một nửa số mô hình thời tiết đồng ý.</p>
        <p className="mt-1"><b>Cách mới:</b> đếm số mô hình đặt mặt mây thấp hơn chỗ đứng trên 100 m. Điểm từ 2.200 m trở lên cần cả 3 mô hình, điểm thấp hơn cần 2. Trời mưa hoặc quang mây thì không khuyên đi.</p>
      </details>
    </>
  );
};

export const AccuracyCompare: React.FC = () => {
  const [data, setData] = useState<CompareFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setFailed(false);
    const url = new URL(`${(import.meta as any).env?.BASE_URL || '/'}accuracy/compare-v1.json`, window.location.href).href;
    fetchWithin(url, 20_000, 1, r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(({ body }) => { if (alive) setData(body as CompareFile); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [attempt]);
  return (
    <section data-testid="accuracy" aria-label="App đoán đúng tới đâu"
      className="max-w-xl mx-auto mt-3 bg-slate-800/50 backdrop-blur-md p-4 rounded-2xl border border-slate-700 text-sm text-slate-200 leading-relaxed">
      <h3 className="text-base font-bold text-sky-300">App đoán đúng tới đâu</h3>
      {data ? <AccuracyView data={data} />
        : failed ? <div role="alert" className="mt-2 text-xs text-amber-200"><p>Chưa tải được bảng so sánh.</p>
            <button onClick={() => setAttempt(a => a + 1)} className="mt-2 min-h-11 rounded-xl border border-slate-600 px-4 font-bold text-white">Thử lại</button></div>
        : <p className="mt-2 text-xs text-slate-400">Đang tải...</p>}
    </section>
  );
};
