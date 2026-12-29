/** What can be found by meaning, and the text that stands for each in the comparison. */

/** A part of the catalog, as the search window takes it (`SearchFinding` of `@soroe/soroe/manager`). */
export type Finding = {
  kind: 'page' | 'component' | 'prop' | 'story';
  /** The entry; for components and props the component's part of the ids. */
  id: string;
  name: string;
  text: string;
};

type Entry = { id: string; type: string; title: string; name: string; subtype?: unknown };

/** Shown under a result. */
const SHOWN = 140;

/** `components-button--primary` → `components-button`. Results are at most one for each of these. */
export const componentOf = (id: string): string => id.split('--')[0] ?? id;

const cut = (text: string): string => (text.length > SHOWN ? `${text.slice(0, SHOWN)}…` : text);
/** The model reads `Components > Button` as a heading; a slash would join the words. */
const heading = (...names: string[]): string =>
  names
    .flatMap((name) => name.split('/'))
    .map((name) => name.trim())
    .filter((name) => name !== '')
    .join(' > ');

export function findingsOf(
  parts: readonly Finding[],
  entries: readonly Entry[],
): { finding: Finding; meaning: string }[] {
  const stories = entries.filter((e) => e.type === 'story' && e.subtype !== 'test');
  const titles = new Map(stories.map((e) => [componentOf(e.id), e.title]));
  const pages = new Map(entries.filter((e) => e.type === 'docs').map((e) => [e.id, e]));
  const written = new Map(
    parts.filter((p) => p.kind === 'component' || p.kind === 'story').map((p) => [p.id, p]),
  );

  const components = [...titles].map(([id, title]) => {
    const { name = title.split('/').at(-1)?.trim() ?? id, text = '' } = written.get(id) ?? {};
    return { finding: { kind: 'component', id, name, text }, head: heading(title) } as const;
  });
  const single = stories.map(({ id, title, name }) => {
    const text = written.get(id)?.text ?? '';
    return { finding: { kind: 'story', id, name, text }, head: heading(title, name) } as const;
  });
  const rest = parts.flatMap((part) => {
    const { kind, id, name, text } = part;
    // The name of a prop alone is found by its letters
    if (kind === 'prop' && text === '') return [];
    if (kind !== 'prop' && kind !== 'page') return [];
    const page = pages.get(id);
    const head = kind === 'prop' ? [titles.get(id) ?? id] : [page?.title ?? '', page?.name ?? ''];
    return [{ finding: { kind, id, name, text }, head: heading(...head, name) }];
  });
  return [...components, ...rest, ...single].map(({ finding, head }) => ({
    finding: { ...finding, text: cut(finding.text) },
    meaning: `${head}\n${finding.text}`,
  }));
}
