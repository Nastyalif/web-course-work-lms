import type { ReactNode } from 'react';
import { uk } from '../../i18n/uk';
import { ApiError } from '../../api/client';
import './AsyncState.scss';

interface AsyncStateProps {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  isEmpty?: boolean;
  onRetry?: () => void;
  children: ReactNode;
}

function getErrorTitle(error: unknown): string {
  if (error instanceof ApiError) {
    return error.problem.title;
  }
  return 'Сталася помилка';
}

export function AsyncState({
  isLoading,
  isError,
  error,
  isEmpty,
  onRetry,
  children,
}: AsyncStateProps) {
  if (isLoading) {
    return (
      <div className="async-state async-state--loading" role="status">
        <span className="async-state__spinner" aria-hidden="true" />
        <p className="async-state__text">{uk.asyncState.loading}</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="async-state async-state--error" role="alert">
        <p className="async-state__text">{getErrorTitle(error)}</p>
        {onRetry && (
          <button type="button" className="async-state__retry" onClick={onRetry}>
            {uk.asyncState.retry}
          </button>
        )}
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="async-state async-state--empty">
        <p className="async-state__text">{uk.asyncState.empty}</p>
      </div>
    );
  }

  return <>{children}</>;
}
