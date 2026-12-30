/**
 * DevTools addon (manager): the Inspect button (`I`) with the Elements panel, the Rendering menu and
 * the Console panel.
 */
import {
  badge,
  button,
  drawing,
  empty,
  logList,
  logText,
  menuField,
  muted,
  panelHeader,
  setToolActive,
} from '#ui';
import { inspect, sliders } from '#ui/drawings';
import { unknown } from '#vendor/valibot.js';

import { STORY_CHANGED } from '../../../coreEvents';
import {
  addons,
  type API,
  h,
  icon,
  toolButton,
  toolMenu,
  types,
  useGlobals,
} from '../../../manager';
import { isRecord } from '../../../shared/guards';
import { readJson } from '../../../shared/model/read';
import { t } from '../../common/i18n';
import type { MessageKey } from '../../locales/ja';
import { notOnDocs, onDocsPage, storyOnly, withoutStory } from '../../manager/storyOnly';
import { MEASURE_GLOBAL } from '../measure/shared';
import { createStayOpen } from '../stayOpen';
import { registerElements } from './elements/manager';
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
import { textOptions, textSizeOf, zoomOptions } from './sizeSteps';

const INSPECT_ICON = drawing(inspect);
const RENDERING_ICON = drawing(sliders);

function InspectTool(toggle: () => void): HTMLElement {
  const [globals, , storyGlobals] = useGlobals();
  return toolButton({
    icon: INSPECT_ICON,
    label: storyOnly(`${t('Inspect on hover')} [I]`),
    onClick: toggle,
    pressed: globals[INSPECT_GLOBAL] === true && !withoutStory(),
    disabled: Object.hasOwn(storyGlobals, INSPECT_GLOBAL) || withoutStory(),
  });
}

type Toggle = { id: string; title: MessageKey; on: Rendering };

const TOGGLES: readonly Toggle[] = [
  { id: 'reducedMotion', title: 'Reduced motion', on: { reducedMotion: 'reduce' } },
  { id: 'contrast', title: 'More contrast', on: { contrast: 'more' } },
  { id: 'media', title: 'Print styles', on: { media: 'print' } },
];

type Option = readonly [value: unknown, title: string];
type Group = { label: string; options: readonly Option[] };

/** A `<select>` row of the menu. Values are JSON, `null` for "as the browser says". */
function choice(
  label: string,
  current: unknown,
  options: readonly (Option | Group)[],
  onPick: (value: unknown) => void,
): HTMLElement {
  const wanted = JSON.stringify(current ?? null);
  // Two browsers may offer the same step: the first one is shown as chosen
  let found = false;
  const option = ([value, title]: Option): HTMLElement => {
    const json = JSON.stringify(value);
    const selected = !found && json === wanted;
    found ||= selected;
    return h('option', { value: json, selected }, title);
  };
  return menuField(
    { label },
    h(
      'select',
      {
        onChange: (e) => {
          if (e.target instanceof HTMLSelectElement) onPick(readJson(unknown(), e.target.value));
        },
      },
      options.map((item) =>
        'label' in item
          ? h('optgroup', { label: item.label }, item.options.map(option))
          : option(item),
      ),
    ),
  );
}

function RenderingTool(stayOpen: (menu: HTMLElement) => void): HTMLElement {
  const [globals, updateGlobals, storyGlobals] = useGlobals();
  const current = renderingOf(globals[RENDERING_GLOBAL]);
  const update = (patch: Record<string, unknown>): void => {
    const next = renderingOf({ ...current, ...patch });
    updateGlobals({ [RENDERING_GLOBAL]: Object.keys(next).length === 0 ? undefined : next });
  };
  const disabled = Object.hasOwn(storyGlobals, RENDERING_GLOBAL) || onDocsPage();
  const menu = toolMenu(
    {
      icon: RENDERING_ICON,
      label: notOnDocs(t('Rendering')),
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
    },
    h(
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
      choice(t('Browser zoom'), current.browserZoom, zoomOptions(current), (browserZoom) => {
        update({ browserZoom });
      }),
      choice(t('Text size'), textSizeOf(current), textOptions(current), (picked) => {
        update({ textScale: undefined, textZoom: undefined, ...(isRecord(picked) ? picked : {}) });
      }),
    ),
  );
  const active = Object.keys(current).length > 0;
  const summary = menu.querySelector('summary');
  if (summary !== null) setToolActive(summary, active);
  if (!disabled) stayOpen(menu);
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
  messages.forEach(({ level, text }) => {
    const last = out.at(-1);
    if (last?.level === level && last.text === text)
      out[out.length - 1] = { ...last, count: last.count + 1 };
    else out.push({ level, text, count: 1 });
  });
  return out.slice(-MAX_MESSAGES);
}

const COLORS: Partial<Record<ConsoleMessage['level'], string>> = {
  error: 'var(--soroe-danger)',
  warn: 'var(--soroe-warning)',
  debug: 'var(--soroe-text-muted)',
};

function ConsolePanel(api: API): HTMLElement {
  const lines = linesOf(api);
  if (lines.length === 0)
    return empty({}, t('What the story writes to the console is shown here.'));
  const clear = (): void => {
    void api.setAddonState(ADDON_ID, []);
  };
  return h(
    'div',
    null,
    panelHeader(
      muted(t('{n} messages', { n: lines.length })),
      button({ onClick: clear }, icon('clear'), t('Clear')),
    ),
    logList(
      ...lines.map(({ level, text, count }) =>
        h(
          'li',
          { 'data-level': level, style: `color: ${COLORS[level] ?? 'inherit'}` },
          h('span', { style: 'min-width: 40px' }, level),
          logText(text),
          count > 1 ? badge({}, `×${String(count)}`) : null,
        ),
      ),
    ),
  );
}

addons.register(ADDON_ID, (api) => {
  const setInspect = (on: boolean): void => {
    if (Object.hasOwn(api.getStoryGlobals(), INSPECT_GLOBAL)) return;
    // Both draw on the hovered element, and Inspect shows what Measure does.
    api.updateGlobals({ [INSPECT_GLOBAL]: on, ...(on ? { [MEASURE_GLOBAL]: false } : {}) });
  };
  const toggle = (): void => {
    if (Object.hasOwn(api.getStoryGlobals(), INSPECT_GLOBAL)) return;
    const on = api.getGlobals()[INSPECT_GLOBAL] !== true;
    setInspect(on);
    elements.onInspect(on);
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
  const stayOpen = createStayOpen();
  const elements = registerElements(api, setInspect);
  addons.add(`${ADDON_ID}/inspect`, {
    type: types.TOOL,
    title: 'Inspect',
    paramKey: PARAM_KEY,
    render: () => InspectTool(toggle),
  });
  addons.add(`${ADDON_ID}/rendering`, {
    type: types.TOOL,
    title: 'Rendering',
    paramKey: PARAM_KEY,
    render: () => RenderingTool(stayOpen),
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
