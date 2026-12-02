import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AsyncState } from './AsyncState';

describe('AsyncState', () => {
  it('shows a loading indicator while isLoading is true', () => {
    render(
      <AsyncState isLoading isError={false}>
        <p>Зміст</p>
      </AsyncState>,
    );

    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('shows an empty message when there is no data', () => {
    render(
      <AsyncState isLoading={false} isError={false} isEmpty>
        <p>Зміст</p>
      </AsyncState>,
    );

    expect(screen.getByText('Тут поки нічого немає.')).toBeTruthy();
  });

  it('shows a retry button on error and calls onRetry when clicked', () => {
    const onRetry = vi.fn();
    render(
      <AsyncState isLoading={false} isError onRetry={onRetry}>
        <p>Зміст</p>
      </AsyncState>,
    );

    const retryButton = screen.getByRole('button', { name: 'Спробувати ще' });
    retryButton.click();

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('renders children when there is no loading, error or empty state', () => {
    render(
      <AsyncState isLoading={false} isError={false}>
        <p>Зміст</p>
      </AsyncState>,
    );

    expect(screen.getByText('Зміст')).toBeTruthy();
  });
});
