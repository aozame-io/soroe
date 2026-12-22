/**
 * Dark mode addon (manager): a toolbar toggle between the light and dark catalog themes, like
 * `storybook-dark-mode`. The choice is saved (same storage key), sent to the canvas as `DARK_MODE`,
 * and `UPDATE_DARK_MODE` from a story switches it.
 */
import { t } from '../../client/i18n';
import { DOCS_RENDERED, STORY_CHANGED } from '../../coreEvents';
import { isRecord } from '../../guards';
import { addons, type API, toolButton, types, useParameter } from '../../manager';
import { themes } from '../../theming';
import {
  applyClasses,
  DARK_MODE_EVENT_NAME,
  type DarkModeParameters,
  type DarkModeStore,
  type Mode,
  readStore,
  UPDATE_DARK_MODE_EVENT_NAME,
  writeStore,
} from './shared';

const ADDON_ID = 'storybook/dark-mode';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const prefersDark = (): boolean =>
  typeof matchMedia === 'function' && matchMedia(DARK_QUERY).matches;

const isMode = (value: unknown): value is Mode => value === 'light' || value === 'dark';

/** The mode in effect: the saved one, else the OS setting. */
export const currentMode = (store: DarkModeStore = readStore()): Mode =>
  store.current ?? (prefersDark() ? 'dark' : 'light');

function apply(api: API | undefined, mode: Mode): void {
  const store = readStore();
  addons.setConfig({ theme: { ...themes[mode], ...store[mode], base: mode } });
  const target = document.querySelector(store.classTarget ?? 'body');
  if (target !== null) applyClasses(target, mode, store);
  api?.emit(DARK_MODE_EVENT_NAME, mode === 'dark');
}

/** Saves `mode` (or the other one) and applies it. */
export function updateMode(api: API | undefined, mode?: Mode): Mode {
  const store = readStore();
  const next = mode ?? (currentMode(store) === 'dark' ? 'light' : 'dark');
  writeStore({ ...store, current: next });
  apply(api, next);
  return next;
}

let lastParams = '';

/** A story's `parameters.darkMode`: saves its themes and classes, and its `current` on a first visit. */
export function syncParameters(api: API | undefined, params: DarkModeParameters): void {
  const json = JSON.stringify(params);
  if (json === lastParams) return;
  lastParams = json;
  const store = readStore();
  const { current, ...rest } = params;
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
  syncParameters(api, isRecord(param) ? param : {});
  const dark = currentMode() === 'dark';
  const title = t(dark ? 'Change theme to light mode' : 'Change theme to dark mode');
  return toolButton(dark ? 'sun' : 'moon', title, () => {
    updateMode(api);
    writeStore({ ...readStore(), userHasExplicitlySetTheTheme: true });
  });
}

// The theme is set before the UI first draws, so it does not flash.
apply(undefined, currentMode());

addons.register(ADDON_ID, (api) => {
  const rerender = (): void => {
    apply(api, currentMode());
  };
  api.on(STORY_CHANGED, rerender);
  api.on(DOCS_RENDERED, rerender);
  api.on(UPDATE_DARK_MODE_EVENT_NAME, (mode: never) => {
    updateMode(api, isMode(mode) ? mode : undefined);
  });
  if (typeof matchMedia === 'function')
    matchMedia(DARK_QUERY).addEventListener('change', (event) => {
      // As in the original: the OS setting no longer applies once the user or the story chose.
      const param = api.getCurrentParameter('darkMode');
      if (readStore().userHasExplicitlySetTheTheme === true) return;
      if (isRecord(param) && isMode(param['current'])) return;
      updateMode(api, event.matches ? 'dark' : 'light');
    });
  addons.add(ADDON_ID, {
    type: types.TOOL,
    title: 'Dark mode',
    render: () => DarkModeTool(api),
  });
});
