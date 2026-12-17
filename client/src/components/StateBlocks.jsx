import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingSkeleton({ rows = 4, className = '' }) {
  return (
    <div className={`space-y-3 animate-pulse ${className}`} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-4 rounded-lg bg-slate-800/80"
          style={{ width: `${92 - (i % 3) * 14}%` }}
        />
      ))}
    </div>
  );
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div
      role="alert"
      className="glass-card rounded-2xl p-5 border border-rose-500/25 flex flex-col items-center text-center gap-3"
    >
      <div className="w-10 h-10 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-400">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <div>
        <h4 className="text-sm font-semibold text-white">{title}</h4>
        {message && <p className="text-xs text-slate-400 mt-1 max-w-xs">{message}</p>}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'No data available', message }) {
  return (
    <div className="glass-card rounded-2xl p-6 flex flex-col items-center text-center gap-2.5">
      <div className="w-10 h-10 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-400">
        <Inbox className="w-5 h-5" />
      </div>
      <h4 className="text-sm font-medium text-slate-200">{title}</h4>
      {message && <p className="text-xs text-slate-400 max-w-xs">{message}</p>}
    </div>
  );
}
