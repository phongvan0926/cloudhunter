import React from 'react';
import { getStoredApiKey } from '../services/modelDiscoveryService';

// Modal API key do App quản lý DUY NHẤT một instance (trước đây Header mount thêm
// một modal riêng → 2 instance với state lệch nhau, lỗi audit #3)
export const Header: React.FC<{ onOpenApiKey: () => void; compact?: boolean }> = ({ onOpenApiKey, compact }) => {
  const activeKey = getStoredApiKey();

  // Một hàng (g7967): ở 390px phần đầu cũ chiếm ~390px, đẩy dự báo xuống dưới nếp gấp
  return (
    <header className={`relative max-w-xl mx-auto flex items-center justify-between gap-2 ${compact ? 'py-2 max-w-5xl' : 'py-3'}`}>
      <h1 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 tracking-tight">
        CloudHunter AI
      </h1>
      <button
        onClick={onOpenApiKey}
        aria-label="Cấu hình Gemini API Key"
        className={`min-h-11 min-w-11 px-3 rounded-full text-xs font-bold transition-all border flex items-center justify-center gap-1.5 ${
          activeKey
            ? 'bg-slate-900/80 text-cyan-400 border-slate-700 hover:border-cyan-400'
            : 'bg-rose-950/80 text-rose-300 border-rose-500/50'
        }`}
      >
        <span>🔑</span>
        <span>{activeKey ? 'Key ✓' : 'Nhập API Key'}</span>
      </button>
    </header>
  );
};
