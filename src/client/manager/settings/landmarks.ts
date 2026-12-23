/**
 * F6 / Shift+F6 move the focus between the landmarks, as in Storybook: sidebar, preview (or the
 * page shown instead of it) and the addon panel, skipping the hidden ones.
 */
import { hasClass } from '#ui';

import { focusTree } from '../sidebar/treeKeys';
import { iframe, pageOverCanvas, panel, app as root, sidebar } from '../ui';

import s from '../shell.module.css';

function landmarks(): HTMLElement[] {
  const page = root.querySelector<HTMLElement>(`.${s['page']}`);
  const list: (HTMLElement | null)[] = [
    hasClass(root, s['no-sidebar']) ? null : sidebar,
    hasClass(root, s['is-page'])
      ? page
      : hasClass(root, s['is-over-canvas'])
        ? pageOverCanvas
        : iframe,
    hasClass(root, s['is-page']) || hasClass(root, s['no-panel']) ? null : panel,
  ];
  return list.filter((l) => l !== null);
}

function focusIn(landmark: HTMLElement): void {
  if (landmark !== sidebar || !focusTree()) landmark.focus();
}

export function moveLandmark(delta: 1 | -1): void {
  const list = landmarks();
  const active = document.activeElement;
  const i = list.findIndex((l) => active !== null && (l === active || l.contains(active)));
  const next = i === -1 ? list.at(delta === 1 ? 0 : -1) : list.at((i + delta) % list.length);
  if (next !== undefined) focusIn(next);
}
