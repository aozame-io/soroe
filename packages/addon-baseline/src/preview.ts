/**
 * The addon's canvas half. The check runs when the panel asks for it, and in `soroe test` for
 * stories with `parameters.baseline.test: 'error'`; until then neither the data nor the CSS parser
 * is loaded.
 */
import { addons, onStoryFinished, onStoryRendered } from '@soroe/soroe/preview-api';

import {
  type BaselineManifest,
  CHECK_EVENT,
  type Report,
  report,
  RESULT_EVENT,
  settingsOf,
} from './shared';

type Context = { id: string; parameters: Record<string, unknown> };
type Entries = { entries: Record<string, { importPath: string } | undefined> };

let loaded: Promise<[BaselineManifest, Entries]> | undefined;

async function json<T>(path: string): Promise<T> {
  const response = await fetch(new URL(path, document.baseURI));
  if (!response.ok) throw new Error(`${path}: ${String(response.status)}`);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- written by the preset and by soroe
  return (await response.json()) as T;
}

async function read(): Promise<[BaselineManifest, Entries]> {
  try {
    return await Promise.all([
      json<BaselineManifest>('manifests/baseline.json'),
      json<Entries>('index.json'),
    ]);
  } catch (error) {
    // Asked for again next time
    loaded = undefined;
    throw error;
  }
}

function load(): Promise<[BaselineManifest, Entries]> {
  // While developing, the project's files change under the page
  if (process.env.NODE_ENV === 'development') return read();
  loaded ??= read();
  return loaded;
}

async function check({ id, parameters }: Context): Promise<Report> {
  const [[manifest, { entries }], { checkStory }] = await Promise.all([
    load(),
    import('./checkStory'),
  ]);
  const uses = await checkStory(document, entries[id]?.importPath ?? '', manifest);
  return report(id, manifest, uses, settingsOf(parameters));
}

let finished: Context | undefined;
/** The story the panel waits for. */
let wanted: string | undefined;

async function answer(): Promise<void> {
  const story = finished;
  if (story === undefined || story.id !== wanted) return;
  wanted = undefined;
  const channel = addons.getChannel();
  const result = await check(story).catch(String);
  // Drawn again meanwhile: the panel asks again
  if (finished === story) channel.emit(RESULT_EVENT, story.id, result);
}

addons.getChannel().on(CHECK_EVENT, (id: string) => {
  wanted = id;
  void answer();
});
onStoryRendered(() => {
  finished = undefined;
});
onStoryFinished(({ id, parameters }) => {
  finished = { id, parameters };
  void answer();
});

/**
 * A page of `soroe test`: not in the catalog's frame, and not a story opened in its own tab. Stories in
 * bun test or Vitest have no catalog around them, so there is no data to check them with.
 */
const isTestPage = (): boolean =>
  '__SOROE__' in globalThis &&
  globalThis.parent === globalThis.window &&
  !new URLSearchParams(location.search).has('id');

const describe = ({ outside }: Report): string =>
  outside.map((f) => `  ${f.name} (${f.id}): ${f.uses[0]?.code ?? ''}`).join('\n');

export async function afterEach({ id, parameters }: Context): Promise<void> {
  if (settingsOf(parameters).test !== 'error' || !isTestPage()) return;
  const result = await check({ id, parameters });
  if (result.outside.length === 0) return;
  throw new Error(
    `Baseline (${String(result.target)}): ${String(result.outside.length)} of the features in use are not supported widely enough\n${describe(result)}`,
  );
}
