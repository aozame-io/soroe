// The shared component styles, adopted by every shadow root (design tokens are inherited from .app-root).
import { css } from 'lit';

import { layout } from './layoutStyles';

const controls = css`
  :host {
    display: block;
  }
  .btn {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    padding: 8px 14px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--c-fg);
    cursor: pointer;
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }

  .btn--primary {
    color: var(--c-on-primary);
    background: var(--c-primary);
    border-color: var(--c-primary);
  }
  .btn--danger {
    color: #fff;
    background: var(--c-danger);
    border-color: var(--c-danger);
  }
  .btn--sm {
    padding: 4px 10px;
    font-size: 12px;
  }
  .btn--lg {
    padding: 12px 20px;
    font-size: 16px;
  }
  .btn:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }

  .spinner {
    width: 12px;
    height: 12px;
    border: 2px solid currentcolor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .field {
    display: grid;
    gap: 4px;
    max-width: 320px;
  }
  .field__label {
    font-weight: 600;
  }
  .field__input {
    padding: 8px 10px;
    font: inherit;
    color: var(--c-fg);
    background: var(--c-bg);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  .field__input[aria-invalid='true'] {
    border-color: var(--c-danger);
  }
  .field__hint {
    color: var(--c-muted);
    font-size: 12px;
  }
  .field__error {
    color: var(--c-danger);
    font-size: 12px;
  }

  .badge {
    display: inline-block;
    padding: 2px 8px;
    font-size: 12px;
    font-weight: 600;
    border-radius: 999px;
  }
  .badge--paid {
    color: var(--c-success);
    background: color-mix(in srgb, var(--c-success) 14%, transparent);
  }
  .badge--pending {
    color: var(--c-warning);
    background: color-mix(in srgb, var(--c-warning) 14%, transparent);
  }
  .badge--refunded {
    color: var(--c-danger);
    background: color-mix(in srgb, var(--c-danger) 14%, transparent);
  }

  .modal-backdrop {
    display: grid;
    place-items: center;
    min-height: 320px;
    padding: 24px;
    background: rgb(0 0 0 / 40%);
  }
  .modal {
    width: min(420px, 100%);
    padding: 20px;
    background: var(--c-bg);
    border-radius: 12px;
    box-shadow: 0 10px 40px rgb(0 0 0 / 25%);
  }
  .modal__title {
    margin: 0 0 8px;
    font-size: 18px;
  }
  .modal__footer {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-top: 16px;
  }

  .tabs__list {
    display: flex;
    gap: 4px;
    border-bottom: 1px solid var(--c-border);
  }
  .tabs__tab {
    padding: 8px 12px;
    font: inherit;
    color: var(--c-muted);
    cursor: pointer;
    background: none;
    border: 0;
    border-bottom: 2px solid transparent;
  }
  .tabs__tab[aria-selected='true'] {
    color: var(--c-fg);
    border-bottom-color: var(--c-primary);
  }
  .tabs__panel {
    padding: 12px 4px;
  }
`;

export const shared = [controls, layout];
