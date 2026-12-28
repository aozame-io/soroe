/**
 * The status filters of the sidebar (`statuses=` in the URL, as in Storybook: `error;!success`,
 * with `related` for `affected`). The store itself is in statusApi.ts.
 */
import { statusValueShortName, toStatusValue, type StatusValue } from '../../../status/statusStore';
import type { IndexEntry } from '../../../types';
import { state } from '../state';
import { internal_fullStatusStore as fullStatusStore } from '../statusApi';
export type StatusSelection = { included: StatusValue[]; excluded: StatusValue[] };

export function parseStatusesParam(param: string | undefined): StatusSelection {
  const out: StatusSelection = { included: [], excluded: [] };
  (param ?? '').split(';').forEach((raw) => {
    const excluded = raw.startsWith('!');
    const value = toStatusValue(excluded ? raw.slice(1) : raw);
    if (value !== undefined) (excluded ? out.excluded : out.included).push(value);
  });
  return out;
}

/** `statuses=` for the URL: unset when no status filter is on. */
export function statusesParam(): string | undefined {
  const { included, excluded } = state.statusFilters;
  if (included.length + excluded.length === 0) return undefined;
  return [
    ...included.map(statusValueShortName).toSorted(),
    ...excluded.map((v) => `!${statusValueShortName(v)}`).toSorted(),
  ].join(';');
}

const statusValuesOf = (id: string, all = fullStatusStore.getAll()): StatusValue[] =>
  Object.values(all[id] ?? {}).map((s) => s.value);

/**
 * Storybook's rule: one of the included values (if any), and none of the excluded ones. The error
 * and warning buttons at the bottom of the sidebar narrow that down further.
 */
export function matchesStatuses(e: IndexEntry): boolean {
  const { statusFilters, testFilters } = state;
  const { included, excluded } = statusFilters;
  if (included.length + excluded.length + testFilters.size === 0) return true;
  const values = statusValuesOf(e.id);
  return (
    (testFilters.size === 0 || values.some((v) => testFilters.has(v))) &&
    (included.length === 0 || included.some((v) => values.includes(v))) &&
    excluded.every((v) => !values.includes(v))
  );
}

const isValue = (v: string): v is StatusValue =>
  toStatusValue(v.replace(/^status-value:/u, '')) === v;

/** The panel's generic selection back to status values. */
export const toStatusSelection = (s: {
  included: string[];
  excluded: string[];
}): StatusSelection => ({
  included: s.included.filter(isValue),
  excluded: s.excluded.filter(isValue),
});

/** Storybook's status filter methods of the manager `API`. */
export type StatusFilterApi = {
  addStatusFilters: (statuses: StatusValue[], excluded: boolean) => Promise<void>;
  removeStatusFilters: (statuses: StatusValue[]) => Promise<void>;
  resetStatusFilters: () => Promise<void>;
  setAllStatusFilters: (included: StatusValue[], excluded: StatusValue[]) => Promise<void>;
};

const without = (values: StatusValue[]): StatusSelection => ({
  included: state.statusFilters.included.filter((v) => !values.includes(v)),
  excluded: state.statusFilters.excluded.filter((v) => !values.includes(v)),
});

/** The methods, given what applies a new selection. */
export function statusFilterApi(apply: (next: StatusSelection) => void): StatusFilterApi {
  const set = (next: StatusSelection): Promise<void> => {
    apply(next);
    return Promise.resolve();
  };
  return {
    addStatusFilters: (values, excluded) => {
      const rest = without(values);
      return set(
        excluded
          ? { ...rest, excluded: [...rest.excluded, ...values] }
          : { ...rest, included: [...rest.included, ...values] },
      );
    },
    removeStatusFilters: (values) => set(without(values)),
    resetStatusFilters: () => set({ included: [], excluded: [] }),
    setAllStatusFilters: (included, excluded) => set({ included, excluded }),
  };
}
