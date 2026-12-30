/** Which stories a test view is about, and what the tests said of them. */
import type { StatusValue } from '../../../shared/status/statusStore';
import { state } from '../state';
import { internal_fullStatusStore as fullStatusStore } from '../statusApi';

/** The sidebar row the view is for (none: all stories). */
export type TestScope = { kind: string; storyIds: string[] };

/** Stories with a status of the type, by its value, in index order. */
export function storiesByStatus(
  typeId: string,
  storyIds?: string[],
): Record<'error' | 'warning' | 'success', string[]> {
  const all = fullStatusStore.getAll();
  const ids = storyIds ?? Object.keys(state.index.entries);
  const having = (value: StatusValue): string[] =>
    ids.filter((id) => all[id]?.[typeId]?.value === value);
  return {
    error: having('status-value:error'),
    warning: having('status-value:warning'),
    success: having('status-value:success'),
  };
}
