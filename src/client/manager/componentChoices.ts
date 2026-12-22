/**
 * Globals the user picked for the components on the settings pages (`locale`, `theme`). They are
 * ordinary globals, as in the toolbar and the URL; what is chosen in the settings is also kept in the
 * browser for the next visit. A link that names a global wins over it.
 */
import { isRecord } from '../../guards';
import type { Globals } from '../../types';
import { state } from './state';
import { store } from './store';

const KEY = 'componentGlobals';

export const sameValue = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

function saved(): Record<string, unknown> {
  const value = store.get(KEY);
  return isRecord(value) ? value : {};
}

/** Keeps a choice for the next visit. The project's own value (or undefined) means no choice. */
export function keepChoice(name: string, value: unknown): void {
  const { [name]: _, ...rest } = saved();
  const own = value === undefined || sameValue(value, state.initialGlobals[name]);
  store.set(KEY, own ? rest : { ...rest, [name]: value });
}

/** For the toolbar: changes a kept choice, so that the next visit does not bring back an older one. */
export function updateChoice(name: string, value: unknown): void {
  if (Object.hasOwn(saved(), name)) keepChoice(name, value);
}

/**
 * The kept choice of a global, when it is one of `options` (another project on the same address may
 * have saved it) and nothing else has set the global yet.
 */
export function choiceToRestore(name: string, options: readonly unknown[]): Globals {
  const value: unknown = saved()[name];
  const current: unknown = state.globals[name];
  const untouched = current === undefined || sameValue(current, state.initialGlobals[name]);
  if (value === undefined || !untouched || sameValue(value, current)) return {};
  return options.some((o) => sameValue(o, value)) ? { [name]: value } : {};
}
