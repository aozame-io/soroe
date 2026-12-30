/**
 * An addon's own way to search (`experimental_setSearchSource`), next to the search by words. Its
 * results are a section of the search window. Without such an addon nothing here runs.
 */
import type { SearchPart } from '../../../shared/search/parts';
import { registry } from '../registry';

/** One result: a part of the catalog, named as in `soroe-search.json`. */
export type SearchFinding = SearchPart;

export type SearchSource = {
  /** The heading over its results, and what stands there until the first ones are there. */
  title: () => string;
  loading: () => string;
  /** Best first. Rejects when it cannot search: its section goes away, the search by words stays. */
  find: (query: string) => Promise<readonly SearchFinding[]>;
  /** Whether its results stand over those by words, whose titles are given (the first ones). */
  isFirst: (query: string, titles: readonly string[]) => boolean;
  /** The sources of the catalog changed (dev server). */
  refresh?: () => void;
};

/** Typing goes on for about this long between two letters. */
const WAIT = 150;

type Asked = {
  query: string;
  /** Of an earlier query, until the new ones are there. */
  findings: readonly SearchFinding[] | undefined;
  isAnswered: boolean;
};

let asked: Asked | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
/** The first answer may take a download; the later ones take a moment. */
let hasAnswered = false;
let hasFailed = false;

/** Asks the addon for `query`, once the typing pauses, and calls `changed` when it has answered. */
export function askSource(query: string, changed: () => void): void {
  const source = registry().searchSource;
  if (source === undefined || hasFailed || asked?.query === query) return;
  clearTimeout(timer);
  const isBlank = query.trim() === '';
  const mine: Asked = {
    query,
    findings: isBlank ? undefined : asked?.findings,
    isAnswered: isBlank,
  };
  asked = mine;
  if (isBlank) return;
  const ask = async (): Promise<void> => {
    try {
      const findings = await source.find(query.trim());
      Object.assign(mine, { findings, isAnswered: true });
      hasAnswered = true;
    } catch (error) {
      // Not when the sources changed meanwhile
      if (asked !== mine) return;
      hasFailed = true;
      console.warn('[soroe] the search of an addon failed; only words are searched', error);
    }
    if (asked === mine) changed();
  };
  timer = setTimeout(() => {
    void ask();
  }, WAIT);
}

/** The sources changed: the last words are asked anew. */
export function refreshSource(changed: () => void): void {
  const { query } = asked ?? {};
  if (query === undefined) return;
  asked = undefined;
  hasFailed = false;
  registry().searchSource?.refresh?.();
  askSource(query, changed);
}

export type SourceState = {
  source: SearchSource;
  findings: readonly SearchFinding[];
  /** `loading`: the first answer takes a while. `stale`: the findings are of what was typed before. */
  state: 'loading' | 'stale' | 'ready';
};

export function sourceState(query: string): SourceState | undefined {
  const source = registry().searchSource;
  if (source === undefined || hasFailed || query.trim() === '') return undefined;
  const { findings = [], isAnswered = false, query: of } = asked ?? {};
  const isReady = isAnswered && of === query;
  return { source, findings, state: isReady ? 'ready' : hasAnswered ? 'stale' : 'loading' };
}
