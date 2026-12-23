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
  const runs = new Set<string>();
  for (let start = 0; start < words.length; start += 1)
    for (let end = start + 1; end <= Math.min(words.length, start + 5); end += 1)
      runs.add(words.slice(start, end).join(''));
  return runs;
}

/** An entry, and the source it is in when there are several. */
export type Named = { id: string; name: string; source?: string | undefined };

/** Entries close to an id that was not found: same component id first, then shared rare words. */
export function suggest(id: string, entries: Named[]): Named[] {
  const componentId = id.split('--')[0] ?? id;
  // An agent may write the source into the id (`design-button`): that word tells nothing
  const sources = new Set(entries.map((e) => e.source));
  const wanted = new Set([...tokens(componentId)].filter((t) => !sources.has(t)));
  const seen = new Map<string, number>();
  for (const e of entries) for (const t of tokens(e.id)) seen.set(t, (seen.get(t) ?? 0) + 1);
  const rare = [...wanted].filter((t) => (seen.get(t) ?? 0) <= Math.max(2, entries.length / 4));
  const score = (e: Named): number => {
    const own = new Set([...tokens(e.id), ...tokens(e.name)]);
    const joined = e.name.toLowerCase().replaceAll(/[^\p{L}\p{M}\p{N}]/gu, '');
    return rare.filter((t) => own.has(t)).length + (wanted.has(joined) ? 2 : 0);
  };
  const tier = (e: Named): number => (e.id === id ? 0 : e.id === componentId ? 1 : 2);
  return entries
    .map((e) => ({ e, tier: tier(e), score: score(e) }))
    .filter((x) => x.tier < 2 || x.score > 0)
    .toSorted((a, b) => a.tier - b.tier || b.score - a.score || a.e.id.localeCompare(b.e.id))
    .slice(0, SUGGESTIONS)
    .map((x) => x.e);
}
