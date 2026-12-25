/** Makes the file the sidebar's search reads (./parts.ts), from the sources: nothing is executed. */
import { resolve } from 'node:path';

import type { ResolvedConfig } from '../config/config';
import { isVirtual } from '../indexer/customIndexer';
import { isMdx } from '../indexer/mdx';
import { descriptionText, htmlText, pageSections } from '../search/pageText';
import type { SearchFile, SearchPart } from '../search/parts';
import { fileTexts, type FileTexts } from '../search/storyFile';
import type { IndexEntry, StoryIndex } from '../types';
import { collectManifest, isManifest, type Collected, type ComponentDocs } from './build';

const CSF = /\.[cm]?[jt]sx?$/u;
const kindOf = (id: string): string => id.split('--')[0] ?? id;
const isPage = (e: IndexEntry): boolean =>
  e.type === 'docs' && (e.html !== undefined || isMdx(e.importPath));

function readText(root: string, importPath: string): Promise<string> {
  return Bun.file(resolve(root, importPath))
    .text()
    .catch(() => '');
}

async function pageParts(root: string, e: IndexEntry): Promise<SearchPart[]> {
  const sections = pageSections(await readText(root, e.importPath), isMdx(e.importPath));
  return sections.map(({ heading, text }) => ({ kind: 'page', id: e.id, name: heading, text }));
}

type Files = ReadonlyMap<string, FileTexts>;

async function storyFiles(root: string, stories: IndexEntry[]): Promise<Files> {
  const paths = [...new Set(stories.map((e) => e.importPath))].filter(
    (p) => CSF.test(p) && !isVirtual(p),
  );
  return new Map(
    await Promise.all(paths.map(async (p) => [p, fileTexts(await readText(root, p))] as const)),
  );
}

/** A component's names and descriptions, from its docgen and its story files. */
function componentParts(
  id: string,
  stories: IndexEntry[],
  o: { files: Files; docs: IndexEntry | undefined; known: ComponentDocs | undefined },
): SearchPart[] {
  const files = [...new Set(stories.map((e) => e.importPath))].flatMap((p) => o.files.get(p) ?? []);
  const first = <T>(read: (f: FileTexts) => T | undefined): T | undefined =>
    files.map(read).find((v) => v !== undefined);
  const props = new Map((o.known?.members ?? []).map((m) => [m.name, m.description]));
  files
    .flatMap((f) => f.props)
    .forEach((p) => {
      if (p.hidden) props.delete(p.name);
      else props.set(p.name, p.description ?? props.get(p.name) ?? '');
    });
  const written = first((f) => f.description);
  // As on the docs page: the parameter, the meta's JSDoc, the component's own
  const description =
    written === undefined && o.docs?.description !== undefined
      ? htmlText(o.docs.description)
      : descriptionText(written ?? o.known?.description ?? '');
  const text = [first((f) => f.subtitle) ?? '', description].filter((s) => s !== '').join(' ');
  const last = stories[0]?.title.split('/').at(-1)?.trim() ?? id;
  const name = o.known?.name ?? last;
  return [
    ...(text === '' && name === last ? [] : [{ kind: 'component' as const, id, name, text }]),
    ...[...props].map(([prop, about]): SearchPart => ({
      kind: 'prop',
      id,
      name: prop,
      text: descriptionText(about),
    })),
  ];
}

function storyParts(stories: IndexEntry[], files: Files): SearchPart[] {
  return stories.flatMap((e) => {
    const written = files.get(e.importPath)?.story(e.exportName);
    const text = written === undefined ? htmlText(e.description ?? '') : descriptionText(written);
    return text === '' ? [] : [{ kind: 'story' as const, id: e.id, name: e.name, text }];
  });
}

/** `manifest`: what the build has already read for the manifests of the same index. */
export async function buildSearch(
  config: ResolvedConfig,
  index: StoryIndex,
  manifest?: Collected,
): Promise<string> {
  const all = Object.values(index.entries);
  // The manifests leave out what has no `manifest` tag; the sidebar does not
  const isLeft = (e: IndexEntry): boolean => manifest === undefined || !isManifest(e);
  const rest = all.some((e) => e.type === 'story' && isLeft(e))
    ? await collectManifest(config, index, (e) => e.type === 'story' && isLeft(e))
    : undefined;
  const known = new Map(
    [...(rest?.components ?? []), ...(manifest?.components ?? [])].map((c) => [c.id, c]),
  );

  const stories = all.filter((e) => e.type === 'story' && e.subtype !== 'test');
  const [pages, files] = await Promise.all([
    Promise.all(all.filter(isPage).map((e) => pageParts(config.root, e))),
    storyFiles(config.root, stories),
  ]);
  const components = Map.groupBy(stories, (e) => kindOf(e.id));
  const parts = pages.flat();
  components.forEach((own, id) => {
    const docs = index.entries[`${id}--docs`];
    parts.push(
      ...componentParts(id, own, { files, docs, known: known.get(id) }),
      ...storyParts(own, files),
    );
  });
  return JSON.stringify({ v: 1, parts } satisfies SearchFile);
}
