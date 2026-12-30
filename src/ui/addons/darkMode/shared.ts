/**
 * Dark mode: the stored state and the class names, shared by the manager and the preview. Same
 * storage key, parameters (`parameters.darkMode`) and events as `storybook-dark-mode`, so the two
 * read each other's saved choice and its configuration works unchanged.
 */
import { readJson } from '../../../shared/model/read';
import type { ThemeVars } from '../../../theming';
import { DarkModeStoreModel } from './storeModel';

export const DARK_MODE_EVENT_NAME = 'DARK_MODE';
export const UPDATE_DARK_MODE_EVENT_NAME = 'UPDATE_DARK_MODE';
/** The preview uses `useDarkMode` or the events: its components can change without the catalog UI. */
export const FOLLOWS_EVENT = 'soroe/dark-mode/follows';
export const STORAGE_KEY = 'sb-addon-themes-3';

export type Mode = 'light' | 'dark';

/** `parameters.darkMode`. */
export type DarkModeParameters = {
  /** Mode at first visit (before the user picks one). Unset: the OS setting. */
  current?: Mode | undefined;
  /** Catalog UI themes (merged over the built-in light / dark themes). */
  dark?: Partial<ThemeVars> | undefined;
  light?: Partial<ThemeVars> | undefined;
  /** Classes put on `classTarget` (default `dark` / `light`). */
  darkClass?: string | string[] | undefined;
  lightClass?: string | string[] | undefined;
  /** Selector of the element that gets the classes, in the UI and in the canvas (default `body`). */
  classTarget?: string | undefined;
  /** Also put the classes in the canvas. */
  stylePreview?: boolean | undefined;
};

export type DarkModeStore = Omit<DarkModeParameters, 'current'> & {
  current?: Mode | undefined;
  /** The canvas's own mode, picked with the button or on the settings page. Unset: the UI's. */
  canvas?: Mode | undefined;
  /** The user clicked the toggle: the OS setting and `current` no longer apply. */
  userHasExplicitlySetTheTheme?: boolean | undefined;
};

export const DARK_QUERY = '(prefers-color-scheme: dark)';

const prefersDark = (): boolean =>
  typeof matchMedia === 'function' && matchMedia(DARK_QUERY).matches;

const storage = (): Storage | undefined => {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
};

export function readStore(): DarkModeStore {
  const raw = storage()?.getItem(STORAGE_KEY);
  return typeof raw === 'string' ? (readJson(DarkModeStoreModel, raw) ?? {}) : {};
}

export function writeStore(next: DarkModeStore): void {
  storage()?.setItem(STORAGE_KEY, JSON.stringify(next));
}

/** The mode in effect: the saved one, else the OS setting. */
export const currentMode = (store: DarkModeStore = readStore()): Mode =>
  store.current ?? (prefersDark() ? 'dark' : 'light');

/** The mode the stories see: their own one, else the UI's. */
export const canvasMode = (store: DarkModeStore = readStore()): Mode =>
  store.canvas ?? currentMode(store);

const classList = (value: string | string[] | undefined, fallback: string): string[] =>
  value === undefined ? [fallback] : [value].flat();

/** Puts the mode's classes on `el` and takes the other mode's off. */
export function applyClasses(el: Element, mode: Mode, params: DarkModeParameters): void {
  const dark = classList(params.darkClass, 'dark');
  const light = classList(params.lightClass, 'light');
  el.classList.remove(...(mode === 'dark' ? light : dark));
  el.classList.add(...(mode === 'dark' ? dark : light));
}
