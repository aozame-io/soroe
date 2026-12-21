// Second half of the shared component styles (tables, forms, cards, layout); split for the file-length limit.
import { css } from 'lit';

export const layout = css`
  .table {
    width: 100%;
    border-collapse: collapse;
  }
  .table th,
  .table td {
    padding: 8px 10px;
    text-align: left;
    border-bottom: 1px solid var(--c-border);
  }
  .table th button {
    padding: 0;
    font: inherit;
    font-weight: 600;
    color: inherit;
    cursor: pointer;
    background: none;
    border: 0;
  }
  .table td.num,
  .table th.num {
    text-align: right;
  }
  .table__footer {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: flex-end;
    padding-top: 8px;
  }
  .table__empty {
    padding: 24px;
    color: var(--c-muted);
    text-align: center;
  }

  .login {
    display: grid;
    gap: 12px;
    width: 320px;
    padding: 24px;
    border: 1px solid var(--c-border);
    border-radius: 12px;
  }
  .login__title {
    margin: 0;
    font-size: 20px;
  }
  .alert {
    padding: 8px 12px;
    color: var(--c-danger);
    background: color-mix(in srgb, var(--c-danger) 10%, transparent);
    border-radius: var(--radius);
  }

  .product {
    display: grid;
    gap: 8px;
    width: 240px;
    padding: 12px;
    border: 1px solid var(--c-border);
    border-radius: 12px;
  }
  .product__image {
    aspect-ratio: 4 / 3;
    background: var(--c-surface);
    border-radius: var(--radius);
  }
  .product__name {
    margin: 0;
    font-size: 16px;
  }
  .product__price {
    font-size: 18px;
    font-weight: 700;
  }
  .product__price s {
    margin-left: 6px;
    font-size: 13px;
    font-weight: 400;
    color: var(--c-muted);
  }
  .product-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, 240px);
    gap: 16px;
  }

  .users {
    display: grid;
    gap: 8px;
    max-width: 360px;
    padding: 0;
    margin: 0;
    list-style: none;
  }
  .users__item {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .avatar {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    font-weight: 700;
    color: var(--c-on-primary);
    background: var(--c-primary);
    border-radius: 50%;
  }
  .users__meta {
    display: grid;
  }
  .users__email {
    color: var(--c-muted);
    font-size: 12px;
  }

  .shell {
    display: grid;
    grid-template-rows: auto 1fr;
    min-height: 100vh;
  }
  .shell__header {
    display: flex;
    gap: 24px;
    align-items: center;
    padding: 12px 24px;
    border-bottom: 1px solid var(--c-border);
  }
  .shell__brand {
    font-size: 16px;
    font-weight: 800;
  }
  .shell__nav {
    display: flex;
    gap: 16px;
  }
  .shell__nav a {
    color: var(--c-muted);
    text-decoration: none;
  }
  .shell__nav a[aria-current='page'] {
    color: var(--c-fg);
    font-weight: 600;
  }
  .shell__main {
    display: grid;
    gap: 24px;
    padding: 24px;
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
  }
  .stat {
    padding: 16px;
    background: var(--c-surface);
    border-radius: 12px;
  }
  .stat__label {
    color: var(--c-muted);
  }
  .stat__value {
    font-size: 24px;
    font-weight: 700;
  }
  .columns {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 24px;
  }
`;
