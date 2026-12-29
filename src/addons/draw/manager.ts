/**
 * Draw addon (manager): a toolbar button and the `D` shortcut that open a bar of drawing tools above the
 * canvas, for a review where one person shares their screen. The drawing itself is in the preview,
 * but for the grid and a comparison: several previews are on screen there, so the catalog's own page
 * holds the drawing over them. So it does on a page without a canvas (the changed stories, the settings),
 * where the toolbar is hidden too: the bar lies on the top of the page, and a button in its corner opens it.
 */
import { drawing } from '#ui';
import type { Board } from '#ui/draw';
import { pencil } from '#ui/drawings';
import { historyKey, type Act, type Can, type Pen } from '#ui/pen';

import { t } from '../../client/i18n';
import { state } from '../../client/manager/state';
import { onGrid } from '../../client/manager/storyOnly';
import { canvas, canvasBars, pageOverCanvas, pageView } from '../../client/manager/ui';
import { addons, toolButton, types } from '../../manager';
import { type Bar, createBar } from './bar';
import { ACT, ADDON_ID, CAN, CLOSE, COLORS, PEN, READY } from './shared';

import css from './bar.module.css';

const PENCIL = drawing(pencil);

const title = (): string => `${t('Draw')} [D]`;

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  target.closest('input, textarea, select, [contenteditable]') !== null;

/** A page that the catalog draws on itself: the name of its drawing, and the part of the screen it covers. */
type OwnPage = { id: string; el: HTMLElement };

function ownPage(): OwnPage | undefined {
  if (onGrid()) return { id: 'grid', el: pageOverCanvas };
  if (state.page !== undefined) return { id: `page:${state.page}`, el: pageView };
  return state.compare !== undefined && state.viewMode === 'story'
    ? { id: `compare:${state.selectedId ?? ''}`, el: canvas }
    : undefined;
}

/* On a page without a canvas the toolbar is hidden: a button in the corner of the page opens the tools. */

type PageButton = { show: (shown: boolean) => void };

/** `create` makes the button anew each time, with the words of the language that is chosen then. */
function pageDrawButton(page: HTMLElement, create: () => HTMLElement): PageButton {
  let el: HTMLElement | undefined;
  return {
    show(shown) {
      if (!shown) {
        el?.remove();
        el = undefined;
        return;
      }
      if (el === undefined) {
        el = document.createElement('div');
        el.className = css['corner'] ?? '';
        el.append(create());
      }
      const { right, bottom } = page.getBoundingClientRect();
      el.style.right = `${String(innerWidth - right)}px`;
      el.style.bottom = `${String(innerHeight - bottom)}px`;
      if (!el.isConnected) page.parentElement?.append(el);
    },
  };
}

/** Tells when the page is shown, hidden, shows something else or gets another size. */
function onResize(page: HTMLElement, tell: () => void): void {
  new ResizeObserver(tell).observe(page);
  new MutationObserver(tell).observe(page, { childList: true });
}

addons.register(ADDON_ID, (api) => {
  let pen: Pen = { tool: 'pen', color: COLORS[0][1], width: 4 };
  let can: Can = { undo: false, redo: false, clear: false };
  let bar: Bar | undefined;

  /** One for each part of the catalog's page that is drawn on. */
  const boards = new Map<HTMLElement, Board>();
  /** Where the drawing is now: `preview`, or the id of a page of the catalog's own. */
  let shown: string | undefined;

  /** The bar is in a row that the grid hides, and the grid starts under it. A page has it on its top. */
  const fit = (): void => {
    const over = bar !== undefined && onGrid();
    const onPage = bar !== undefined && ownPage()?.el === pageView;
    if (bar !== undefined) {
      const home = onPage ? pageView.parentElement : canvasBars;
      if (bar.el.parentElement !== home) home?.append(bar.el);
      const { top, left, width } = pageView.getBoundingClientRect();
      Object.assign(bar.el.style, {
        visibility: over ? 'visible' : '',
        position: onPage ? 'fixed' : '',
        zIndex: onPage ? '11' : '',
        boxSizing: onPage ? 'border-box' : '',
        top: onPage ? `${String(top)}px` : '',
        left: onPage ? `${String(left)}px` : '',
        width: onPage ? `${String(width)}px` : '',
      });
    }
    pageOverCanvas.style.top = over ? `${String(canvasBars.offsetHeight)}px` : '';
    pageView.style.paddingTop = onPage ? `${String(bar?.el.offsetHeight ?? 0)}px` : '';
    button.show(bar === undefined && ownPage()?.el === pageView);
  };
  const drawHere = async (page: OwnPage): Promise<void> => {
    const known = boards.get(page.el);
    if (known !== undefined) {
      // At once: a stroke that begins right after a tool was picked is not dropped
      known.open(page.id);
      known.take(pen);
      return;
    }
    const { drawOnPage } = await import('#ui/draw');
    if (bar === undefined || ownPage()?.id !== page.id) return; // closed or left meanwhile
    let board = boards.get(page.el);
    if (board === undefined) {
      board = drawOnPage(
        {
          label: () => t('Text'),
          can: (next) => {
            can = next;
            bar?.update(pen, can);
          },
          close: () => {
            if (bar !== undefined) toggle();
          },
        },
        page.el,
      );
      boards.set(page.el, board);
    }
    board.open(page.id);
    board.take(pen);
  };
  const send = (): void => {
    const page = bar === undefined ? undefined : ownPage();
    shown = bar === undefined ? undefined : (page?.id ?? 'preview');
    fit();
    api.emit(PEN, bar === undefined || page !== undefined ? undefined : pen);
    boards.forEach((board, el) => {
      if (el !== page?.el) board.take();
    });
    if (page !== undefined) void drawHere(page);
  };
  const act = (what: Act): void => {
    const page = ownPage();
    if (page === undefined) api.emit(ACT, what);
    else boards.get(page.el)?.act(what);
  };
  const toggle = (): void => {
    if (bar === undefined) {
      bar = createBar({
        take: (next) => {
          pen = { ...pen, ...next };
          bar?.update(pen, can);
          send();
        },
        act,
        close: () => {
          toggle();
          const tool = document.querySelector<HTMLElement>('[data-draw-tool]');
          // In the closed box of the "…" button it cannot take the focus
          const target =
            tool?.checkVisibility() === false
              ? document.querySelector<HTMLElement>('[data-more-tools]')
              : tool;
          target?.focus({ preventScroll: true });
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

  const button = pageDrawButton(pageView, () => {
    const el = toolButton({ icon: PENCIL, label: title(), onClick: toggle, pressed: false });
    el.dataset['drawTool'] = '';
    return el;
  });
  /** Another page since the last time: the drawing moves between the preview and the catalog's page. */
  const moved = (): void => {
    if (bar !== undefined && shown !== (ownPage()?.id ?? 'preview')) send();
    else fit();
  };
  onResize(pageView, moved);

  api.on(READY, send);
  api.on(CAN, (next: Can) => {
    can = next;
    bar?.update(pen, can);
  });
  api.on(CLOSE, () => {
    if (bar !== undefined) toggle();
  });
  document.addEventListener('keydown', (e) => {
    const key = bar === undefined || isTyping(e.target) ? undefined : historyKey(e);
    if (key === undefined) return;
    e.preventDefault();
    act(key);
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
      moved();
      const el = toolButton({
        icon: PENCIL,
        label: title(),
        onClick: toggle,
        pressed: bar !== undefined,
      });
      el.dataset['drawTool'] = '';
      return el;
    },
  });
});
