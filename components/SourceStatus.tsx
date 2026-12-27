import React, { useEffect, useState } from 'react';
import { fetchWithin } from '../services/weatherService';

/**
 * SourceStatus - "App lấy tin ở đâu": từng nguồn bằng chứng quét lúc nào, ra bao nhiêu tin, còn chạy không (phiếu g521f).
 * Mọi con số đọc từ data/observations/sources-status.json do bộ thu ghi sau mỗi lượt (bang_nguon.py); không gõ số bằng tay ở đây.
 * Chỉ hiển thị: không tham gia điểm, trạng thái hay lời khuyên đi.
 */
type TinhTrang = 'OK' | 'RONG' | 'HONG' | 'TRE' | 'CHUA_CHAY';
interface Dem { ngay: string; tim?: number; doc?: number; dat?: number; ngayDang?: number; khongQuet?: boolean }
interface Nguon { key: string; ten: string; nhom: 'FB' | 'NGOAI' | 'DOI_CHIEU'; quetGanNhat: string | null; tinhTrang: TinhTrang; loi: string | null; homNay: Dem; lichSu: Dem[] }
interface TiLe { tu: string; den: string; n: number; tim_lai: number; ti_le: number | null }
interface Tin { quet: string; ngay: string; nguon: string; dangLuc: string; noi: string; seaLevel: string; url: string; mucTin: 'CAO' | 'VUA' | 'CHI_NGAY_DANG' }
export interface SourceFile {
  capNhat: string; ngay: string; nguon: Nguon[];
  timLai: { truoc: TiLe | null; sau: TiLe | null; chayLai: TiLe | null };
  nguonBo: { ten: string; lyDo: string; ngayThu: string }[]; tinMoi: Tin[];
}

const URL_BANG = 'https://raw.githubusercontent.com/phongvan0926/cloudhunter/main/data/observations/sources-status.json';
/** Bảng ghi hai lần mỗi ngày; cũ hơn chừng này giờ thì phải nói ra. */
export const STALE_HOURS = 30;
const TINH_TRANG: Record<TinhTrang, [string, string]> = {
  OK: ['Đang chạy', 'text-emerald-300'], RONG: ['Không có tin', 'text-slate-300'], HONG: ['Hỏng', 'text-red-300'],
  TRE: ['Quá giờ chưa quét', 'text-amber-300'], CHUA_CHAY: ['Chưa chạy lượt nào', 'text-slate-400'],
};
const MAY: Record<string, string> = { BELOW: 'mây dưới chân', AT_EYE: 'mây ngang tầm mắt', ABOVE: 'mù trùm', NONE: 'không có biển mây' };
const NHOM: [Nguon['nhom'], string][] = [['NGOAI', 'Ngoài Facebook'], ['FB', 'Facebook'], ['DOI_CHIEU', 'Đối chiếu riêng']];

const dm = (d: string) => `${+d.slice(8, 10)}/${+d.slice(5, 7)}`;
const gio = (s: string) => new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric' });
const tiLe = (t: TiLe) => `${t.tim_lai}/${t.n}${t.ti_le === null ? '' : ` (${Math.round(t.ti_le * 100)}%)`}`;
/** Chỉ mở đường dẫn https; dữ liệu đọc từ mạng nên không tin sẵn. */
const linkOk = (u: string) => /^https:\/\//.test(u);

const Card: React.FC<{ n: Nguon }> = ({ n }) => {
  const [chu, mau] = TINH_TRANG[n.tinhTrang] ?? [n.tinhTrang, 'text-slate-300'];
  const h = n.homNay;
  // Nguồn mới thì chỉ kể từ ngày quét đầu tiên; ngày hụt ở giữa vẫn hiện dấu "-".
  const ngay = [...n.lichSu].reverse(), tu = ngay.findIndex(d => !d.khongQuet), ls = tu < 0 ? [] : ngay.slice(tu);
  return (
    <li className="border-t border-slate-700/60 py-2" data-testid={`source-${n.key}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-slate-100">{n.ten}</span>
        <span className={`shrink-0 text-xs font-bold ${mau}`}>{chu}</span>
      </div>
      <p className="text-xs text-slate-400">{n.quetGanNhat ? `Quét lần cuối ${gio(n.quetGanNhat)}` : 'Chưa có lượt quét'}</p>
      <p className="text-xs text-slate-300 tabular-nums">
        {h.khongQuet ? `Ngày ${dm(h.ngay)} chưa quét`
          : n.nhom === 'DOI_CHIEU' ? `Ngày ${dm(h.ngay)}: soi ${h.tim} điểm, ${h.dat} điểm thấy biển mây`
          : `Ngày ${dm(h.ngay)}: thấy ${h.tim}, đọc ${h.doc}, đủ tin ${h.dat}${h.ngayDang ? `, chỉ rõ ngày đăng ${h.ngayDang}` : ''}`}
      </p>
      {n.loi && n.tinhTrang !== 'OK' && <p className="text-xs text-amber-200">Lý do: {n.loi}</p>}
      {ls.length > 1 && <p className="text-[11px] text-slate-400 tabular-nums">
        {n.nhom === 'DOI_CHIEU' ? 'Điểm thấy biển mây' : 'Tin đủ tin cậy'} từng ngày: {ls.map(d => `${dm(d.ngay)}: ${d.khongQuet ? '-' : d.dat}`).join(' · ')}
      </p>}
    </li>
  );
};

export const SourceView: React.FC<{ data: SourceFile; now?: number }> = ({ data, now = Date.now() }) => {
  const thu = data.nguon.filter(n => n.nhom !== 'DOI_CHIEU');
  const chay = thu.filter(n => n.tinhTrang === 'OK').length;
  const hong = thu.filter(n => n.tinhTrang === 'HONG' || n.tinhTrang === 'TRE');
  const dat = thu.reduce((s, n) => s + (n.homNay.dat ?? 0), 0);
  const { truoc, sau, chayLai } = data.timLai;
  const cu = now - new Date(data.capNhat).getTime() > STALE_HOURS * 3600_000;
  const ten = Object.fromEntries(data.nguon.map(n => [n.key, n.ten]));
  return (
    <>
      <p className="mt-2 font-semibold text-slate-100" data-testid="sources-verdict">
        {chay}/{thu.length} nguồn đang chạy{hong.length ? `, ${hong.length} nguồn cần xem: ${hong.map(n => n.ten).join(', ')}` : ''}. Ngày {dm(data.ngay)} có {dat} tin đủ tin cậy.
      </p>
      <p className="mt-1 text-xs text-slate-400">Bảng ghi lúc {gio(data.capNhat)}. Máy tự quét trưa 12:30 và tối 20:30.</p>
      {cu && <p role="alert" className="mt-1 text-xs text-amber-200">Bảng này đã quá {STALE_HOURS} giờ chưa được ghi mới, bộ thu có thể đang hỏng.</p>}

      <h4 className="mt-4 font-bold text-slate-100">Máy tự tìm lại được bao nhiêu tin thêm tay</h4>
      <ul className="mt-1 text-xs text-slate-300 space-y-1" data-testid="sources-recall">
        <li>Trước khi mở rộng: {truoc ? `${tiLe(truoc)} tin, từ ${dm(truoc.tu)} đến ${dm(truoc.den)}` : 'chưa đo'}</li>
        <li>Từ khi mở rộng: {sau?.n ? `${tiLe(sau)} tin, từ ${dm(sau.tu)} đến ${dm(sau.den)}` : sau ? `chưa có tin nào thêm tay từ ${dm(sau.tu)} để so` : 'bắt đầu đếm từ 28/12'}</li>
        {chayLai && <li>Chạy lại cách tìm mới trên các ngày cũ: {tiLe(chayLai)} tin, từ {dm(chayLai.tu)} đến {dm(chayLai.den)}. Bài cũ có thể đã bị xoá nên số này chỉ để tham khảo.</li>}
      </ul>

      {NHOM.map(([k, t]) => (
        <React.Fragment key={k}>
          <h4 className="mt-4 font-bold text-slate-100">{t}</h4>
          <ul className="mt-1">{data.nguon.filter(n => n.nhom === k).map(n => <Card key={n.key} n={n} />)}</ul>
        </React.Fragment>
      ))}

      <h4 className="mt-4 font-bold text-slate-100">Tin mới ngoài Facebook</h4>
      {data.tinMoi.length === 0 ? <p className="mt-1 text-xs text-slate-400">Bảy ngày qua chưa có tin nào rõ ngày và rõ nơi.</p> : (
        <ul className="mt-1" data-testid="sources-news">
          {data.tinMoi.filter(t => linkOk(t.url)).map(t => (
            <li key={t.url} className="border-t border-slate-700/60">
              <a href={t.url} target="_blank" rel="noopener noreferrer" className="min-h-11 py-2 flex flex-col justify-center text-xs">
                <span className="font-semibold text-sky-300 underline underline-offset-2">{t.noi}: {MAY[t.seaLevel] ?? 'chưa rõ mây'}</span>
                <span className="text-slate-400">
                  {t.mucTin === 'CHI_NGAY_DANG' ? `Đăng ngày ${dm(t.ngay)}, chưa chắc ngày chụp nên không tính` : `Thấy ngày ${dm(t.ngay)}, độ tin ${t.mucTin === 'CAO' ? 'cao' : 'vừa'}`} · {ten[t.nguon] ?? t.nguon}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}

      <details className="mt-2 text-xs text-slate-300">
        <summary className="min-h-11 flex items-center cursor-pointer font-semibold text-sky-300">Nguồn đã thử mà bỏ ({data.nguonBo.length})</summary>
        <ul className="space-y-1.5" data-testid="sources-dropped">{data.nguonBo.map(b => <li key={b.ten}><b>{b.ten}:</b> {b.lyDo} Thử ngày {dm(b.ngayThu)}.</li>)}</ul>
      </details>
      <p className="mt-2 text-xs text-slate-400">
        "Đủ tin" là bài nói rõ nơi, rõ ngày thấy mây và không phải ảnh cũ để bán phòng, bán tour. Bài còn chỗ ngờ, như chỉ có một bài tổng hợp nhắc tới, thì vẫn đếm ở đây nhưng chưa dùng để chấm. Tin tự thu chỉ dùng để chấm lại dự báo, không làm đổi điểm biển mây.
      </p>
    </>
  );
};

export const SourceStatus: React.FC = () => {
  const [data, setData] = useState<SourceFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setFailed(false);
    fetchWithin(URL_BANG, 20_000, 1, r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(({ body }) => { if (alive) setData(body as SourceFile); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [attempt]);
  return (
    <section data-testid="sources" aria-label="App lấy tin ở đâu"
      className="max-w-xl mx-auto mt-3 bg-slate-800/50 backdrop-blur-md p-4 rounded-2xl border border-slate-700 text-sm text-slate-200 leading-relaxed">
      <h3 className="text-base font-bold text-sky-300">App lấy tin ở đâu</h3>
      {data ? <SourceView data={data} />
        : failed ? <div role="alert" className="mt-2 text-xs text-amber-200"><p>Chưa tải được bảng nguồn.</p>
            <button onClick={() => setAttempt(a => a + 1)} className="mt-2 min-h-11 rounded-xl border border-slate-600 px-4 font-bold text-white">Thử lại</button></div>
        : <p className="mt-2 text-xs text-slate-400">Đang tải...</p>}
    </section>
  );
};
