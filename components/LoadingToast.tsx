import React, { useEffect, useState } from 'react';

/**
 * Báo "đang tải" dính đáy màn hình (g988e): bấm một điểm trong bảng xếp hạng thì nút quay duy nhất nằm
 * tít dưới form, đo trên điện thoại mạng chậm 7-9 giây màn hình không đổi gì.
 */
export const LoadingToast: React.FC<{ spot: string | null }> = ({ spot }) => {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    setSec(0);
    if (!spot) return;
    const t = setInterval(() => setSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [spot]);
  if (!spot) return null;
  return (
    <div role="status" data-testid="loading-toast"
      className="fixed left-3 right-3 bottom-3 z-40 mx-auto max-w-xl flex items-center gap-3 rounded-2xl border border-cyan-500/60 bg-slate-900/95 p-3 shadow-2xl pointer-events-none">
      <span aria-hidden="true" className="shrink-0 w-5 h-5 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
      <span className="min-w-0 text-sm text-slate-100">
        Đang tải dự báo cho <b>{spot}</b>...
        <span className="block text-[11px] text-slate-400">{sec} giây - mạng chậm có thể mất 10-20 giây</span>
      </span>
    </div>
  );
};
