/**
 * Dark mode addon (manager): a toolbar toggle between light and dark, like `storybook-dark-mode`. It
 * switches what the canvas shows; where the components know no dark mode, the catalog UI, as the
 * original does. The choice is saved (same storage key), sent to the canvas as `DARK_MODE`,
 * and `UPDATE_DARK_MODE` from a story switches it.
 */
import { DOCS_RENDERED, STORY_CHANGED, STORY_RENDERED } from '../../../coreEvents';
import { addons, type API, toolButton, types, useParameter } from '../../../manager';
import { isRecord } from '../../../shared/guards';
import { themes, type ThemeVars, toThemePair } from '../../../theming';
import { t } from '../../common/i18n';
import { modeLabel } from '../../manager/modeLabel';
import { addThemeSetting, getConfig, onConfig, registry } from '../../manager/registry';
import {
  applyClasses,
  canvasMode,
  currentMode,
  DARK_QUERY,
  DARK_MODE_EVENT_NAME,
  type DarkModeParameters,
  type DarkModeStore,
  FOLLOWS_EVENT,
  type Mode,
  readStore,
  UPDATE_DARK_MODE_EVENT_NAME,
  writeStore,
} from './shared';

const ADDON_ID = 'storybook/dark-mode';

const isMode = (value: unknown): value is Mode => value === 'light' || value === 'dark';

const other = (mode: Mode): Mode => (mode === 'dark' ? 'light' : 'dark');

/**
 * The pair of `addons.setConfig({ theme: { light, dark } })`. It is there before the UI first draws, while
 * `parameters.darkMode` comes with the canvas: on a first visit the built-in theme shows until then.
 */
let given: ReturnType<typeof toThemePair>;

/** The catalog UI's colors in this mode. */
const themeOf = (mode: Mode, store: DarkModeStore): ThemeVars => ({
  ...themes[mode],
  ...(given ?? store)[mode],
  base: mode,
});

function apply(api: API | undefined, mode: Mode): void {
  const store = readStore();
  addons.setConfig({ theme: themeOf(mode, store) });
  // The config is the same when only the canvas changed
  registry().sendCanvasColors();
  const target = document.querySelector(store.classTarget ?? 'body');
  if (target !== null) applyClasses(target, mode, store);
  api?.emit(DARK_MODE_EVENT_NAME, canvasMode(store) === 'dark');
}

/** Saves `mode` (or the other one) and applies it. */
export function updateMode(api: API | undefined, mode?: Mode): Mode {
  const store = readStore();
  const next = mode ?? other(currentMode(store));
  writeStore({ ...store, current: next });
  apply(api, next);
  return next;
}

let lastParams = '';
/** `parameters.darkMode.current` of the last story. */
let projectMode: Mode | undefined;
/**
 * Whether stories use the addon's hooks. Their modules load with the stories, so it is unknown before the
 * first one is drawn, as on an MDX page: the button is then for the canvas, whose docs pages follow it.
 */
let hasHooks: boolean | undefined;

/** A story's `parameters.darkMode`: saves its themes and classes, and its `current` on a first visit. */
export function syncParameters(api: API | undefined, params: DarkModeParameters): void {
  const json = JSON.stringify(params);
  if (json === lastParams) return;
  lastParams = json;
  const store = readStore();
  const { current, ...rest } = params;
  projectMode = current;
  writeStore({
    ...store,
    ...rest,
    ...(store.current === undefined ? {} : { current: store.current }),
  });
  if (store.userHasExplicitlySetTheTheme !== true && current !== undefined)
    updateMode(api, current);
  else apply(api, currentMode());
}

function DarkModeTool(api: API): HTMLElement {
  const param = useParameter<unknown>('darkMode', {});
  const params: DarkModeParameters = isRecord(param) ? param : {};
  syncParameters(api, params);
  if (hasHooks !== false || params.stylePreview === true) {
    const isDark = canvasMode() === 'dark';
    return toolButton({
      icon: isDark ? 'sun' : 'moon',
      label: modeLabel(isDark, false),
      onClick: () => chooseCanvas(api, isDark ? 'light' : 'dark'),
    });
  }
  const dark = currentMode() === 'dark';
  const title = t(dark ? 'Change theme to light mode' : 'Change theme to dark mode');
  return toolButton({
    icon: dark ? 'sun' : 'moon',
    label: title,
    onClick: () => {
      const { canvas: _, ...store } = readStore();
      writeStore(store);
      updateMode(api);
      writeStore({ ...readStore(), userHasExplicitlySetTheTheme: true });
    },
  });
}

// The theme is set before the UI first draws, so it does not flash.
apply(undefined, currentMode());

/** The user's choice; undefined goes back to the project's `current`, else the OS setting. */
function choose(api: API, mode: Mode | undefined): void {
  const { current: _, ...store } = readStore();
  const current = mode ?? projectMode;
  writeStore({
    ...store,
    ...(current === undefined ? {} : { current }),
    userHasExplicitlySetTheTheme: mode !== undefined,
  });
  apply(api, currentMode());
}

/** The canvas follows the UI until the user picks a mode for it alone. */
function chooseCanvas(api: API, mode: Mode | undefined): void {
  const { canvas: _, ...store } = readStore();
  writeStore({ ...store, ...(mode === undefined ? {} : { canvas: mode }) });
  apply(api, currentMode());
  api.refresh();
}

/** Keeps the project's pair, and puts the theme of the mode in its place. */
function adoptPair(): void {
  const pair = toThemePair(getConfig().theme);
  if (pair === undefined) return;
  given = pair;
  apply(undefined, currentMode());
}

addons.register(ADDON_ID, (api) => {
  // The project's manager.ts has run by now
  adoptPair();
  onConfig(adoptPair);
  registry().uiMode = {
    chosen: () => {
      const store = readStore();
      return store.userHasExplicitlySetTheTheme === true ? store.current : undefined;
    },
    automatic: () => projectMode ?? currentMode({}),
    choose: (mode) => choose(api, mode),
    canvas: () => {
      const store = readStore();
      const mode = canvasMode(store);
      return { mode, theme: themeOf(mode, store) };
    },
  };
  addThemeSetting(ADDON_ID, () => ({
    order: 50,
    label: t('Light or dark components'),
    description: t(
      'For docs pages, and stories that follow the dark mode addon. The catalog UI is not affected.',
    ),
    options: [
      { value: '', title: t('Same as the catalog UI') },
      { value: 'light', title: t('Light') },
      { value: 'dark', title: t('Dark') },
    ],
    value: readStore().canvas ?? '',
    choose: (value) => chooseCanvas(api, isMode(value) ? value : undefined),
  }));
  const learn = (value: boolean): void => {
    if (hasHooks === value) return;
    hasHooks = value;
    api.refresh();
  };
  api.on(FOLLOWS_EVENT, () => learn(true));
  // The module of a story that uses them has announced itself before the story is drawn
  api.on(STORY_RENDERED, () => learn(hasHooks ?? false));
  const rerender = (): void => {
    apply(api, currentMode());
  };
  api.on(STORY_CHANGED, rerender);
  api.on(DOCS_RENDERED, rerender);
  api.on(UPDATE_DARK_MODE_EVENT_NAME, (mode: never) => {
    // A story that switches the mode wants to see it itself
    const { canvas: _, ...store } = readStore();
    const next = isMode(mode) ? mode : other(canvasMode());
    writeStore(store);
    updateMode(api, next);
    // The settings page, when the UI's own mode is the same as before
    api.refresh();
  });
  if (typeof matchMedia === 'function')
    matchMedia(DARK_QUERY).addEventListener('change', (event) => {
      // As in the original: the OS setting no longer applies once the user or the story chose.
      const param = api.getCurrentParameter('darkMode');
      if (readStore().userHasExplicitlySetTheTheme === true) return;
      if (isRecord(param) && isMode(param['current'])) return;
      // Not saved: the next visit asks the OS again
      const { current: _, ...store } = readStore();
      writeStore(store);
      apply(api, event.matches ? 'dark' : 'light');
    });
  addons.add(ADDON_ID, {
    type: types.TOOL,
    title: 'Dark mode',
    render: () => DarkModeTool(api),
  });
});
