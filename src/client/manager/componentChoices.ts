/**
 * Globals the user picked for the components on the settings pages (`locale`, `theme`). They are
 * ordinary globals, as in the toolbar and the URL; what is chosen in the settings is also kept in the
 * browser for the next visit. A link that names a global wins over it.
 */
import { LOCALE_GLOBAL } from '../../addons/i18n/shared';
import { isRecord } from '../../guards';
import type { Globals } from '../../types';
import { getConfig } from './registry';
import { state } from './state';
import { store } from './store';

const KEY = 'componentGlobals';

export const sameValue = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

function saved(): Record<string, unknown> {
  const value = store.get(KEY);
  return isRecord(value) ? value : {};
}

/** Without a choice, the components' language follows the browser (`setConfig({ componentLocale })`). */
export const followsBrowser = (name: string): boolean =>
  name === LOCALE_GLOBAL && getConfig().componentLocale === 'browser';

/** Whether the user chose a value for this global. */
export const hasChoice = (name: string): boolean => Object.hasOwn(saved(), name);

export function forgetChoice(name: string): void {
  const { [name]: _, ...rest } = saved();
  store.set(KEY, rest);
}

/**
 * Keeps a choice for the next visit. The project's own value (or undefined) means no choice, except
 * where the browser would otherwise decide.
 */
export function keepChoice(name: string, value: unknown): void {
  const own = sameValue(value, state.initialGlobals[name]) && !followsBrowser(name);
  if (value === undefined || own) forgetChoice(name);
  else store.set(KEY, { ...saved(), [name]: value });
}

/**
 * For the toolbar: changes a kept choice, so that the next visit does not bring back an older one.
 * Where the browser decides without one, every pick is a choice.
 */
export function updateChoice(name: string, value: unknown): void {
  if (hasChoice(name) || followsBrowser(name)) keepChoice(name, value);
}

/** The kept choice of a global, when it is one of `options`: another project on the same address may have saved it. */
export function keptChoice(name: string, options: readonly unknown[]): Globals {
  const value: unknown = saved()[name];
  return value !== undefined && options.some((o) => sameValue(o, value)) ? { [name]: value } : {};
}

/** The kept choice, for options that are known late: only while nothing else has set the global. */
export function choiceToRestore(name: string, options: readonly unknown[]): Globals {
  const current: unknown = state.globals[name];
  const untouched = current === undefined || sameValue(current, state.initialGlobals[name]);
  const kept = keptChoice(name, options);
  return untouched && !sameValue(kept[name], current) ? kept : {};
}
