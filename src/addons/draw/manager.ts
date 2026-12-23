/**
 * Draw addon (manager): a toolbar button and the `D` shortcut that open a bar of drawing tools above the
 * canvas, for a review where one person shares their screen. The drawing itself is in the preview.
 */
import { pencil } from '#icons/drawings';

import { t } from '../../client/i18n';
import { onGrid } from '../../client/manager/storyOnly';
import { canvasBars } from '../../client/manager/ui';
import { addons, toolButton, types } from '../../manager';
import { type Bar, createBar } from './bar';
import {
  ACT,
  ADDON_ID,
  CAN,
  type Can,
  CLOSE,
  COLORS,
  historyKey,
  type Pen,
  PEN,
  READY,
} from './shared';

const PENCIL = { svg: `<path d="${pencil}"/>` };

const title = (): string => `${t('Draw')} [D]`;

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  target.closest('input, textarea, select, [contenteditable]') !== null;

addons.register(ADDON_ID, (api) => {
  let pen: Pen = { tool: 'pen', color: COLORS[0][1], width: 4 };
  let can: Can = { undo: false, redo: false, clear: false };
  let bar: Bar | undefined;

  const send = (): void => api.emit(PEN, bar === undefined ? undefined : pen);
  const toggle = (): void => {
    // The grid shows many stories, and its previews cannot be drawn on
    if (onGrid()) return;
    if (bar === undefined) {
      bar = createBar({
        take: (next) => {
          pen = { ...pen, ...next };
          bar?.update(pen, can);
          send();
        },
        act: (act) => api.emit(ACT, act),
        close: () => {
          toggle();
          document.querySelector<HTMLElement>('[data-draw-tool]')?.focus({ preventScroll: true });
        },
      });
      bar.update(pen, can);
      canvasBars.append(bar.el);
    } else {
      bar.el.remove();
      bar = undefined;
    }
    send();
    api.refresh();
  };

  api.on(READY, send);
  api.on(CAN, (next: Can) => {
    can = next;
    bar?.update(pen, can);
  });
  api.on(CLOSE, () => {
    if (bar !== undefined) toggle();
  });
  document.addEventListener('keydown', (e) => {
    const act = bar === undefined || isTyping(e.target) ? undefined : historyKey(e);
    if (act === undefined) return;
    e.preventDefault();
    api.emit(ACT, act);
  });
  void api.setAddonShortcut('draw', {
    label: title(),
    defaultShortcut: ['D'],
    actionName: 'toggle',
    showInMenu: false,
    action: toggle,
  });
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOL,
    title: 'Draw',
    render: () => {
      const el = toolButton(PENCIL, title(), toggle, bar !== undefined && !onGrid(), onGrid());
      el.dataset['drawTool'] = '';
      return el;
    },
  });
});
