/**
 * DevTools addon (manager): the Inspect button (`I`), the Rendering menu and the Console panel.
 */
import { t } from '../../client/i18n';
import type { MessageKey } from '../../client/locales/ja';
import { STORY_CHANGED } from '../../coreEvents';
import { addons, type API, h, icon, toolButton, toolMenu, types, useGlobals } from '../../manager';
import { MEASURE_GLOBAL } from '../measure/shared';
import {
  ADDON_ID,
  CONSOLE_EVENT,
  type ConsoleMessage,
  INSPECT_GLOBAL,
  MAX_MESSAGES,
  PARAM_KEY,
  type Rendering,
  RENDERING_GLOBAL,
  renderingOf,
} from './shared';

const INSPECT_ICON = {
  svg: '<path d="M6 13.5H3.5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1V6"/><path d="m7.5 7.5 2.3 6.5 1.4-2.8 2.8-1.4z"/>',
};
const RENDERING_ICON = {
  svg: '<path d="M2 4.5h6M12 4.5h2M2 11.5h2M8 11.5h6"/><circle cx="10" cy="4.5" r="2"/><circle cx="6" cy="11.5" r="2"/>',
};

function InspectTool(toggle: () => void): HTMLElement {
  const [globals, , storyGlobals] = useGlobals();
  return toolButton(
    INSPECT_ICON,
    `${t('Inspect on hover')} [I]`,
    toggle,
    globals[INSPECT_GLOBAL] === true,
    Object.hasOwn(storyGlobals, INSPECT_GLOBAL),
  );
}

type Toggle = { id: string; title: MessageKey; on: Rendering };

const TOGGLES: readonly Toggle[] = [
  { id: 'reducedMotion', title: 'Reduced motion', on: { reducedMotion: 'reduce' } },
  { id: 'contrast', title: 'More contrast', on: { contrast: 'more' } },
  { id: 'media', title: 'Print styles', on: { media: 'print' } },
];

/** A `<select>` row of the menu. Values are JSON, `null` for "as the browser says". */
function choice(
  label: string,
  current: string | number | undefined,
  options: readonly [value: string | number | null, title: string][],
  onPick: (value: unknown) => void,
): HTMLElement {
  return h(
    'label',
    { class: 'soroe-menu-item' },
    h('span', { style: 'flex: 1' }, label),
    h(
      'select',
      {
        onChange: (e) => {
          if (e.target instanceof HTMLSelectElement) onPick(JSON.parse(e.target.value));
        },
      },
      options.map(([value, title]) =>
        h('option', { value: JSON.stringify(value), selected: value === (current ?? null) }, title),
      ),
    ),
  );
}

/** The menu now in the toolbar: it is drawn anew on every change, and should stay open meanwhile. */
let shown: HTMLDetailsElement | undefined;

const controls = (menu: Element): HTMLElement[] => [
  ...menu.querySelectorAll<HTMLElement>('summary, input, select'),
];

/** Keeps the menu open, and the focus in it, when a new one takes its place. */
function keepOpen(menu: HTMLDetailsElement): void {
  const before = shown;
  shown = menu;
  if (before?.open !== true) return;
  menu.open = true;
  const { activeElement } = document;
  const focused =
    activeElement instanceof HTMLElement ? controls(before).indexOf(activeElement) : -1;
  if (focused !== -1) queueMicrotask(() => controls(menu)[focused]?.focus());
}

function RenderingTool(): HTMLElement {
  const [globals, updateGlobals, storyGlobals] = useGlobals();
  const current = renderingOf(globals[RENDERING_GLOBAL]);
  const update = (patch: Record<string, unknown>): void => {
    const next = renderingOf({ ...current, ...patch });
    updateGlobals({ [RENDERING_GLOBAL]: Object.keys(next).length === 0 ? undefined : next });
  };
  const disabled = Object.hasOwn(storyGlobals, RENDERING_GLOBAL);
  const menu = toolMenu({
    icon: RENDERING_ICON,
    label: t('Rendering'),
    disabled,
    items: TOGGLES.map(({ id, title }) => ({
      id,
      title: t(title),
      checked: Object.hasOwn(current, id),
    })),
    onToggle: (id, checked) => {
      const toggle = TOGGLES.find((item) => item.id === id);
      update(checked ? { ...toggle?.on } : { [id]: undefined });
    },
    footer: h(
      'div',
      null,
      choice(
        t('Color scheme'),
        current.colorScheme,
        [
          [null, t('System')],
          ['light', t('Light')],
          ['dark', t('Dark')],
        ],
        (colorScheme) => {
          update({ colorScheme });
        },
      ),
      choice(
        t('Animation speed'),
        current.animationSpeed,
        [
          [null, '100%'],
          [0.25, '25%'],
          [0.1, '10%'],
          [0, t('Stopped')],
        ],
        (animationSpeed) => {
          update({ animationSpeed });
        },
      ),
    ),
  });
  const active = Object.keys(current).length > 0;
  menu.querySelector('summary')?.classList.toggle('is-active', active);
  if (menu instanceof HTMLDetailsElement && !disabled) keepOpen(menu);
  return menu;
}

type Line = ConsoleMessage & { count: number };

const linesOf = (api: API): Line[] => api.getAddonState<Line[]>(ADDON_ID) ?? [];

/** Appends messages; one that repeats the line before it raises that line's count. */
export function appendMessages(
  lines: readonly Line[],
  messages: readonly ConsoleMessage[],
): Line[] {
  const out = [...lines];
  for (const { level, text } of messages) {
    const last = out.at(-1);
    if (last?.level === level && last.text === text)
      out[out.length - 1] = { ...last, count: last.count + 1 };
    else out.push({ level, text, count: 1 });
  }
  return out.slice(-MAX_MESSAGES);
}

const COLORS: Partial<Record<ConsoleMessage['level'], string>> = {
  error: 'var(--danger)',
  warn: 'var(--warn)',
  debug: 'var(--muted)',
};

function ConsolePanel(api: API): HTMLElement {
  const lines = linesOf(api);
  if (lines.length === 0)
    return h(
      'div',
      { class: 'soroe-empty' },
      t('What the story writes to the console is shown here.'),
    );
  const clear = (): void => {
    void api.setAddonState(ADDON_ID, []);
  };
  return h(
    'div',
    { class: 'soroe-actions' },
    h(
      'div',
      { class: 'soroe-actions-head' },
      h('span', { class: 'soroe-muted' }, t('{n} messages', { n: lines.length })),
      h('button', { class: 'soroe-btn', onClick: clear }, icon('clear', 16), t('Clear')),
    ),
    h(
      'ol',
      { class: 'soroe-action-list' },
      lines.map(({ level, text, count }) =>
        h(
          'li',
          { 'data-level': level, style: `color: ${COLORS[level] ?? 'inherit'}` },
          h('span', { style: 'min-width: 40px' }, level),
          h('span', { class: 'soroe-action-args' }, text),
          count > 1 ? h('span', { class: 'soroe-badge' }, `×${String(count)}`) : null,
        ),
      ),
    ),
  );
}

addons.register(ADDON_ID, (api) => {
  const toggle = (): void => {
    if (Object.hasOwn(api.getStoryGlobals(), INSPECT_GLOBAL)) return;
    const on = api.getGlobals()[INSPECT_GLOBAL] !== true;
    // Both draw on the hovered element, and Inspect shows what Measure does.
    api.updateGlobals({ [INSPECT_GLOBAL]: on, ...(on ? { [MEASURE_GLOBAL]: false } : {}) });
  };
  void api.setAddonShortcut('inspect', {
    label: `${t('Toggle Inspect')} [I]`,
    defaultShortcut: ['I'],
    actionName: 'inspect',
    showInMenu: false,
    action: toggle,
  });
  api.on(CONSOLE_EVENT, (messages: never) => {
    void api.setAddonState(ADDON_ID, appendMessages(linesOf(api), messages));
  });
  api.on(STORY_CHANGED, () => {
    void api.setAddonState(ADDON_ID, []);
  });
  // The canvas takes the clicks there, so the menu does not see them.
  globalThis.addEventListener('blur', () => {
    if (shown !== undefined) shown.open = false;
  });
  addons.add(`${ADDON_ID}/inspect`, {
    type: types.TOOL,
    title: 'Inspect',
    match: ({ viewMode }) => viewMode === 'story',
    paramKey: PARAM_KEY,
    render: () => InspectTool(toggle),
  });
  addons.add(`${ADDON_ID}/rendering`, {
    type: types.TOOL,
    title: 'Rendering',
    match: ({ viewMode }) => viewMode === 'story',
    paramKey: PARAM_KEY,
    render: () => RenderingTool(),
  });
  addons.add(`${ADDON_ID}/panel`, {
    type: types.PANEL,
    title: () => {
      const count = linesOf(api).length;
      return count === 0 ? t('Console') : `${t('Console')} (${String(count)})`;
    },
    match: ({ viewMode }) => viewMode === 'story',
    paramKey: PARAM_KEY,
    render: () => ConsolePanel(api),
  });
});
