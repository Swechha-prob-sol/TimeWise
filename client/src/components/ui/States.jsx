import { AlertTriangle, Loader2 } from 'lucide-react';

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted" role="status">
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      {Icon && (
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft text-brand">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="max-w-xs text-xs text-muted">{hint}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center" role="alert">
      <AlertTriangle className="h-5 w-5 text-red-500" />
      <p className="text-sm font-medium">Something went wrong</p>
      <p className="max-w-xs text-xs text-muted">{error?.message || 'Please try again.'}</p>
      {onRetry && <button className="btn-outline mt-1" onClick={onRetry}>Try again</button>}
    </div>
  );
}
