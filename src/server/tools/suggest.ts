/** Ids close to one that does not exist, as Storybook 11's docs tools suggest them. */

/** At most this many close ids are suggested for an id that does not exist. */
const SUGGESTIONS = 5;

/** Lower-case words of an id or name, and every run of up to 5 of them joined (`text-field`). */
function tokens(value: string): Set<string> {
  const words = value
    .replaceAll(/([a-z0-9])([A-Z])/gu, '$1 $2')
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);
  // 1 to 5 words in a row, from each word on
  return new Set(
    words.flatMap((_, start) => {
      const run = words.slice(start, start + 5);
      return run.map((_word, i) => run.slice(0, i + 1).join(''));
    }),
  );
}

const joined = (name: string): string => name.toLowerCase().replaceAll(/[^\p{L}\p{M}\p{N}]/gu, '');

/** An entry, and the source it is in when there are several. */
export type Named = {
  id: string;
  name: string;
  source?: string | undefined;
  /** The components documented with it (the meta's `subcomponents`). */
  parts?: string[] | undefined;
};

/** Entries close to an id that was not found: same component id first, then shared rare words. */
export function suggest(
  id: string,
  entries: Named[],
): (Omit<Named, 'parts'> & { part: string | undefined })[] {
  const componentId = id.split('--')[0] ?? id;
  // An agent may write the source into the id (`design-button`): that word tells nothing
  const sources = new Set(entries.map((e) => e.source));
  const wanted = new Set([...tokens(componentId)].filter((t) => !sources.has(t)));
  const seen = new Map<string, number>();
  entries.forEach((e) => {
    tokens(e.id).forEach((t) => {
      seen.set(t, (seen.get(t) ?? 0) + 1);
    });
  });
  const rare = [...wanted].filter((t) => (seen.get(t) ?? 0) <= Math.max(2, entries.length / 4));
  const partOf = (e: Named): string | undefined => e.parts?.find((p) => wanted.has(joined(p)));
  const score = (e: Named): number => {
    const own = new Set([...tokens(e.id), ...tokens(e.name)]);
    const named = wanted.has(joined(e.name)) || partOf(e) !== undefined;
    return rare.filter((t) => own.has(t)).length + (named ? 2 : 0);
  };
  const tier = (e: Named): number => (e.id === id ? 0 : e.id === componentId ? 1 : 2);
  return entries
    .map((e) => ({ e, tier: tier(e), score: score(e) }))
    .filter((x) => x.tier < 2 || x.score > 0)
    .toSorted((a, b) => a.tier - b.tier || b.score - a.score || a.e.id.localeCompare(b.e.id))
    .slice(0, SUGGESTIONS)
    .map(({ e }) => ({ id: e.id, name: e.name, source: e.source, part: partOf(e) }));
}
