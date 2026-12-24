/**
 * Color picker (manager): a toolbar button and the `C` shortcut. It opens the browser's eyedropper,
 * which reads any pixel; where there is none, the user points at an element in the canvas.
 */
import { menuAnchor } from '#ui';
import { sameColor } from '#ui/page/color';
import type { Rgba } from '#ui/page/contrast';
import { pickPixel } from '#ui/page/pixel';
import type { Picked } from '#ui/page/pointer';

import { t } from '../../client/i18n';
import { addons, type API, toolButton, types } from '../../manager';
import { drawnAgain } from '../stayOpen';
import { resultBox, type Result } from './result';
import { ADDON_ID, LOOKUP, PICKED, POINT, VARIABLES } from './shared';

/** The "…" button of the toolbar, for a tool in its box, which closes when the tool is pressed. */
const standIn = (tool: HTMLElement): HTMLElement | null =>
  tool.closest('[data-tool-box]') === null
    ? null
    : document.querySelector<HTMLElement>('[data-more-tools]');

const title = (): string => `${t('Pick a color')} [C]`;

function createTool(api: API): { el: HTMLElement; label: () => void; pick: () => void } {
  let busy = false;
  let pointing = false;
  let result: Result | undefined;
  let box: HTMLElement | undefined;

  const tool = toolButton('eyedropper', title(), () => pick());
  const el = menuAnchor({}, tool);

  const mark = (): void => {
    tool.ariaPressed = String(busy || pointing);
  };
  const close = (): void => {
    box?.remove();
    box = undefined;
  };
  const focusTool = (): void => {
    (standIn(tool) ?? tool).focus({ preventScroll: true });
  };
  const closeToTool = (): void => {
    close();
    focusTool();
  };
  const draw = (): void => {
    if (result === undefined) return;
    const old = box;
    const hadFocus = old?.contains(document.activeElement) === true;
    box = resultBox(result, () => pick(), closeToTool);
    box.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      closeToTool();
    });
    if (old === undefined) (standIn(tool)?.parentElement ?? el).append(box);
    else {
      drawnAgain(box);
      old.replaceWith(box);
    }
    // Stays in a narrow window
    const past = box.getBoundingClientRect().right - (innerWidth - 8);
    if (past > 0) box.style.marginLeft = `${String(-past)}px`;
    if (old === undefined || hadFocus) box.focus({ preventScroll: true });
  };
  const show = (color: Rgba, use?: Picked['use']): void => {
    const previous =
      result !== undefined && sameColor(result.color, color) ? result.previous : result?.color;
    result = { color, use, previous };
    draw();
  };
  const point = (on: boolean): void => {
    pointing = on;
    mark();
    api.emit(POINT, on);
  };

  async function start(): Promise<void> {
    busy = true;
    mark();
    const color = await pickPixel();
    busy = false;
    mark();
    if (color === 'unsupported') {
      point(true);
    } else if (color === 'none') {
      focusTool();
    } else {
      show(color);
      api.emit(LOOKUP, color);
    }
  }
  function pick(): void {
    if (busy) return;
    if (pointing) {
      point(false);
      return;
    }
    close();
    void start();
  }

  api.on(PICKED, (picked?: Picked) => {
    pointing = false;
    mark();
    if (picked === undefined) focusTool();
    else show(picked.color, picked.use);
  });
  api.on(VARIABLES, (color: Rgba, variables: string[]) => {
    if (result === undefined || !sameColor(result.color, color)) return;
    result = { ...result, variables };
    if (box !== undefined) draw();
  });
  return {
    el,
    pick,
    label: () => {
      tool.title = title();
      tool.ariaLabel = title();
    },
  };
}

addons.register(ADDON_ID, (api) => {
  const { el, label, pick } = createTool(api);
  void api.setAddonShortcut('color-picker', {
    label: title(),
    defaultShortcut: ['C'],
    actionName: 'pick',
    showInMenu: false,
    action: pick,
  });
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOL,
    title: 'Color picker',
    render: () => {
      label();
      return el;
    },
  });
});
