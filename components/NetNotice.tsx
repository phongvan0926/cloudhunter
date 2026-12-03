import React from 'react';
import { friendlyError } from '../services/errorText';
import { freshnessLine } from '../services/freshness';

const RetryButton: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <button onClick={onRetry} className="mt-2 block w-full min-h-11 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-xs">
    🔄 Thử lại
  </button>
);

export const LoadError: React.FC<{ prefix: string; error: string; onRetry: () => void }> = ({ prefix, error, onRetry }) => (
  <div role="alert" className="mt-3 text-xs text-rose-300 bg-rose-950/50 border border-rose-700/50 rounded-xl p-3 leading-relaxed">
    {prefix}. {friendlyError(error)?.text ?? error}
    <RetryButton onRetry={onRetry} />
  </div>
);

export const SavedCopyNote: React.FC<{ at: number; onRetry: () => void }> = ({ at, onRetry }) => (
  <div role="alert" data-testid="saved-copy" className="mt-3 text-xs text-amber-200 bg-amber-950/40 border border-amber-500/50 rounded-xl p-3 leading-relaxed">
    ⚠️ {freshnessLine(at, true, Date.now()).text}
    <RetryButton onRetry={onRetry} />
  </div>
);
