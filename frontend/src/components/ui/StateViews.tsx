import type { ReactNode } from 'react';

export function LoadingState({ label = '...' }: { label?: string }) {
    return (
        <div className="state-view">
            <span className="spinner" />
            <span>{label}</span>
        </div>
    );
}

export function ErrorState({
    message,
    onRetry,
    retryLabel = 'Retry'
}: {
    message?: string;
    onRetry?: () => void;
    retryLabel?: string;
}) {
    return (
        <div className="state-view state-error">
            <span>{message ?? 'Request failed'}</span>
            {onRetry ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
                    {retryLabel}
                </button>
            ) : null}
        </div>
    );
}

export function EmptyState({ children }: { children: ReactNode }) {
    return <div className="state-view state-empty">{children}</div>;
}
