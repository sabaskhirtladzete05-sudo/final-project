import { AlertCircle } from 'lucide-react';

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="state-panel" style={{ borderStyle: 'solid', borderColor: 'var(--line-subtle)' }}>
      <div className="spinner" aria-hidden="true" />
      <span className="muted" style={{ fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        {label}
      </span>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description, actionLabel, onAction, icon: Icon }) {
  return (
    <div className="state-panel">
      {Icon && <Icon size={28} color="#71717a" strokeWidth={1.6} />}
      <h3 className="display-md" style={{ marginTop: 4 }}>
        {title}
      </h3>
      {description && (
        <p className="muted" style={{ maxWidth: 420, margin: 0, fontSize: 14.5 }}>
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary" style={{ marginTop: 8 }} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
