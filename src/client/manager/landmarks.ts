/**
 * F6 / Shift+F6 move the focus between the landmarks, as in Storybook: sidebar, preview (or the
 * page shown instead of it) and the addon panel, skipping the hidden ones.
 */
import { iframe, panel, app as root, sidebar } from './ui';

function landmarks(): HTMLElement[] {
  const cls = root.classList;
  const page = root.querySelector<HTMLElement>('.soroe-page');
  const list: (HTMLElement | null)[] = [
    cls.contains('no-sidebar') ? null : sidebar,
    cls.contains('is-page') ? page : iframe,
    cls.contains('is-page') || cls.contains('no-panel') ? null : panel,
  ];
  return list.filter((l) => l !== null);
}

function focusIn(landmark: HTMLElement): void {
  const target =
    landmark === sidebar
      ? (sidebar.querySelector<HTMLElement>('.soroe-leaf.is-selected') ?? sidebar)
      : landmark;
  target.focus();
}

export function moveLandmark(delta: 1 | -1): void {
  const list = landmarks();
  const active = document.activeElement;
  const i = list.findIndex((l) => active !== null && (l === active || l.contains(active)));
  const next = i === -1 ? list.at(delta === 1 ? 0 : -1) : list.at((i + delta) % list.length);
  if (next !== undefined) focusIn(next);
}
