/**
 * The bar at the bottom of the sidebar (dev server only), as Storybook's: how many statuses are
 * errors and warnings, each a filter for its stories, and a button that clears the statuses.
 */
import './testStatusBar.css';
import type { StatusValue } from '../../statusStore';
import type { App } from './app';
import { h, icon } from './dom';
import { config, state } from './state';
import { clearStatuses, internal_fullStatusStore as fullStatusStore } from './statusApi';
import { sidebar } from './ui';

const KINDS = [
  { value: 'status-value:error', name: 'errors', filter: 'error' },
  { value: 'status-value:warning', name: 'warnings', filter: 'warning' },
] as const satisfies { value: StatusValue; name: string; filter: string }[];

const bar = h('div', { class: 'soroe-test-bar', id: 'sidebar-bottom-wrapper', hidden: true });
sidebar.append(bar);

const statuses = (): { value: StatusValue }[] =>
  Object.values(fullStatusStore.getAll()).flatMap((byType) => Object.values(byType));

export function renderTestStatusBar(app: App): void {
  const all = statuses();
  const counts = KINDS.map((kind) => ({
    kind,
    count: all.filter((s) => s.value === kind.value).length,
  }));
  // A filter whose last status went away no longer applies
  for (const { kind, count } of counts) if (count === 0) state.testFilters.delete(kind.value);
  bar.hidden = !config.dev || counts.every(({ count }) => count === 0);
  if (bar.hidden) return;
  const buttons = counts.flatMap(({ kind: { value, name, filter }, count }) => {
    if (count === 0) return [];
    const active = state.testFilters.has(value);
    return [
      h(
        'button',
        {
          id: `${name}-found-filter`,
          class: `soroe-test-count is-${filter}${active ? ' is-active' : ''}`,
          'aria-pressed': String(active),
          'aria-label': `Filter main navigation to show ${String(count)} tests with ${name}`,
          title: active
            ? `Clear test ${filter} filter`
            : `Filter sidebar to show ${String(count)} tests with ${name}`,
          onClick: () => {
            if (!state.testFilters.delete(value)) state.testFilters.add(value);
            app.renderSidebar();
          },
        },
        icon(value === 'status-value:error' ? 'fail' : 'warn', 14),
        count < 1000 ? String(count) : '999+',
      ),
    ];
  });
  bar.replaceChildren(
    ...buttons,
    h(
      'button',
      {
        id: 'clear-statuses',
        class: 'soroe-tool',
        title: 'Clear all statuses',
        'aria-label': 'Clear all statuses',
        onClick: () => {
          state.testFilters.clear();
          clearStatuses();
        },
      },
      icon('clear', 14),
    ),
  );
}
