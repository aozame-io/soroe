/**
 * The story on screen, drawn from code that the reader wrote in the Code tab. Nothing is saved: the code
 * comes from the manager's page with a message, never from the address, so that opening a link cannot run
 * someone's code.
 *
 * The tab shows one of two things (../source.ts), and both can be edited:
 * - the story's own source, `export const Primary = { … }`: it takes the place of the story
 * - tags made from the args, `<Button primary>Save</Button>`: they take the place of its render function
 */
import type { Args, IndexEntry, RendererModule, RenderResult } from '../../../shared/types';
import type { CsfModule, PreparedStory } from '../../../story/run/compose';
import { CREATE_ELEMENT, evaluate, FRAGMENT, WrittenCodeError } from './compile';
import { scopeValues } from './scope';

const STORY_CODE = /^\s*export\s/mu;
const SCRIPT = /^[jt]sx?$/u;

/** A story file without tags in it. */
const isPlainScript = ({ importPath }: IndexEntry): boolean => /\.[cm]?[jt]s$/u.test(importPath);

/** Whether the code of the tab can be edited: Vue's and Svelte's tags are no TSX. */
export function isEditable(
  { code, language }: { code: string; language: string },
  entry: IndexEntry,
  renderer: RendererModule,
): boolean {
  // Angular cannot take a new class in place, and a story made by `.test()` has no code of its own
  if (!SCRIPT.test(language) || renderer.reloadOnUpdate === true || entry.subtype === 'test')
    return false;
  return renderer.written !== undefined || (STORY_CODE.test(code) && isPlainScript(entry));
}

export type Edited = {
  entry: IndexEntry;
  mod: CsfModule;
  /** The story as its file has it. */
  original: PreparedStory;
  renderer: RendererModule;
  /** The story of a module: the file's, with the written story in the place of its own. */
  prepare: (mod: CsfModule) => PreparedStory;
};

/** Args that the tags show in full: what is written of them is what they are. */
const isPlain = (value: unknown): boolean =>
  ['string', 'number', 'boolean', 'undefined'].includes(typeof value) || value === null;

type Tags = { code: string; keys: string[] };

/**
 * The tags do not say everything: a function is shown as `() => {}`, an element without its props. Where
 * such a value still stands as the tab showed it, the arg itself is meant, so a handler that was not
 * touched is still logged in Actions. Its text gives way to a name of the same length, which keeps the
 * places in error messages.
 */
function withArgs(code: string, { original, renderer }: Edited): Tags {
  return Object.entries(original.initialArgs)
    .filter(([key, value]: [string, unknown]) => key !== 'children' && !isPlain(value))
    .reduce<Tags>(
      (out, [key, value]: [string, unknown]) => {
        const shown =
          renderer.sourceSnippet?.(original.component, { [key]: value }, original.name) ?? '';
        const at = shown.indexOf(`${key}={`);
        const text = at === -1 ? '' : shown.slice(at, shown.lastIndexOf('}') + 1);
        const name = `$${String(out.keys.length)}`;
        const room = text.length - key.length - 3;
        if (room < name.length || !out.code.includes(text)) return out;
        return {
          code: out.code.replaceAll(text, () => `${key}={${name.padEnd(room)}}`),
          keys: [...out.keys, key],
        };
      },
      { code, keys: [] },
    );
}

async function fromTags(
  code: string,
  names: Map<string, unknown>,
  edited: Edited,
): Promise<PreparedStory> {
  const { original, renderer } = edited;
  const shown = renderer.sourceSnippet?.(original.component, {}, original.name) ?? '';
  const tag = /^\s*<(?<name>[A-Z][\w$]*)[\s/>]/u.exec(shown)?.groups?.['name'];
  // The tag is the component's own name, which the story file may import under another one
  if (tag !== undefined) names.set(tag, original.component);
  const { code: tags, keys } = withArgs(code.trimEnd().replace(/;$/u, ''), edited);
  const params = ['args', 'children', ...keys.map((_, i) => `$${String(i)}`)].join(', ');
  // An emptied field is on the way to something else, and until then it draws nothing
  const { render } = await evaluate(tags.trim() === '' ? 'null' : tags, names, {
    before: `export function render(${params}) { return (`,
    after: '\n); }',
    tsx: true,
  });
  if (typeof render !== 'function') throw new WrittenCodeError('No tags');
  const draw = (args: Args): RenderResult => {
    const values: unknown[] = ['children', ...keys].map((key): unknown => args[key]);
    const drawn: unknown = Reflect.apply(render, undefined, [args, ...values]);
    return drawn;
  };
  return { ...original, unboundStoryFn: original.decorate(draw) };
}

async function fromStory(
  code: string,
  names: Map<string, unknown>,
  { entry, mod, prepare }: Edited,
): Promise<PreparedStory> {
  const { default: _meta, ...stories } = await evaluate(code, names, {
    tsx: !isPlainScript(entry),
  });
  const story = stories[entry.exportName] ?? Object.values(stories)[0];
  if (story === undefined) throw new WrittenCodeError(`export const ${entry.exportName} = …`);
  return prepare({ ...mod, [entry.exportName]: story });
}

/** The story that `code` describes. Throws what keeps it from being drawn. */
export function writtenStory(code: string, edited: Edited): Promise<PreparedStory> {
  const { written } = edited.renderer;
  const names = new Map<string, unknown>([
    ...Object.entries(written?.names ?? {}),
    ...scopeValues(edited.entry.importPath),
    [CREATE_ELEMENT, written?.createElement],
    [FRAGMENT, written?.Fragment],
  ]);
  return STORY_CODE.test(code) ? fromStory(code, names, edited) : fromTags(code, names, edited);
}
