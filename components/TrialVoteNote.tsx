import React, { useEffect, useState } from 'react';
import { MOUNTAIN_DB } from '../constants/mountains';
import { fetchTrialNote, trialDate, TrialNote } from '../services/trialVote';

const dm = (d: string) => `${+d.slice(8, 10)}/${+d.slice(5, 7)}`;

export const TrialVoteView: React.FC<{ note: TrialNote }> = ({ note }) => (
  <aside data-testid="trial-vote" aria-label="Dòng thử nghiệm"
    className="rounded-2xl border border-dashed border-amber-500/50 bg-slate-900/60 p-4 text-sm leading-relaxed text-slate-200">
    <p>
      <span className="mr-2 inline-block rounded-full border border-amber-500/50 px-2 py-0.5 text-[11px] font-bold text-amber-300">Thử nghiệm</span>
      <b className="text-white">Sáng mai {dm(note.date)}: cách tính mới nghiêng về nên đi {MOUNTAIN_DB[note.key].name.split(' (')[0]}.</b>
    </p>
    <p className="mt-1 text-xs text-slate-300">
      App đang thử cách này và chưa kiểm xong, nên nó có thể khác kết luận chính ở trên. Mây có thể trùm cả chỗ đứng, lên tới nơi vẫn có thể gặp mù trên đỉnh.
    </p>
    {note.windy && (
      <p data-testid="trial-vote-wind" className="mt-1 text-xs font-semibold text-amber-200">
        Gió mạnh: dự báo tới khoảng {note.wind} km/h ở độ cao {MOUNTAIN_DB[note.key].elevation.toLocaleString('vi-VN')} m. Mang áo chắn gió, đứng xa mép vực.
      </p>
    )}
  </aside>
);

/** Đứng ngoài #ch-share-card nên không vào ảnh chia sẻ; không báo đang tải hay lỗi vì im lặng không có nghĩa là không có mây. */
export const TrialVoteNote: React.FC<{ spotKey?: string; standing?: number; dates: string[] }> = ({ spotKey, standing, dates }) => {
  const [now, setNow] = useState(() => new Date());
  const [note, setNote] = useState<TrialNote | null>(null);
  useEffect(() => {   // để trang mở qua nửa đêm rồi quay lại: "sáng mai" đã là ngày khác
    const f = () => { if (!document.hidden) setNow(new Date()); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  const date = trialDate(spotKey, standing, dates, undefined, now);
  useEffect(() => {
    let alive = true;
    setNote(null);
    if (spotKey && date) fetchTrialNote(spotKey, date).then(n => { if (alive) setNote(n); }).catch(() => { /* thiếu dữ liệu: không hiện gì */ });
    return () => { alive = false; };
  }, [spotKey, date]);
  return note && note.key === spotKey && note.date === date ? <TrialVoteView note={note} /> : null;
};
