/**
 * Reads a Svelte CSF file (`*.stories.svelte`: `defineMeta()` in `<script module>` and `<Story>`
 * elements) without running it, for the index and for the bundler. The rules (which names, tags and
 * comments count, what each story's source is) follow the Svelte CSF built into Storybook 11
 * (`@storybook/svelte`, MIT, see THIRD_PARTY_NOTICES.md).
 */
import { jsDocBefore } from '../../shared/csf/csfSource';
import { isRecord } from '../../shared/guards';
import {
  child,
  fragment,
  isNode,
  memberOf,
  nameOf,
  type Node,
  nodes,
  snippetName,
  stringOf,
  stringsOf,
  unwrapped,
} from './ast';
import { findMetaCall, type MetaCall } from './metaCall';
import { type FileFacts, readStories, type SvelteStory } from './story';

export type SvelteStories = {
  meta: {
    title?: string | undefined;
    id?: string | undefined;
    tags: string[];
    /** The JSDoc above the call. */
    description?: string | undefined;
  };
  stories: SvelteStory[];
  /** What the bundler rewrites (src/compile/svelteCsf/compile.ts). */
  call: MetaCall;
};

/** `parse` of `svelte/compiler`. */
export type Parse = (code: string, options: { filename: string; modern: true }) => unknown;

function metaString(props: Map<string, Node>, key: string): string | undefined {
  const node = props.get(key);
  if (node === undefined) return undefined;
  const text = stringOf(unwrapped(node));
  if (text === undefined)
    throw new Error(`\`${key}\` of the meta must be a string literal, so that it can be indexed`);
  return text;
}

/** The name of `component`, as a tag: `Button`, `Input.Select`. */
function tagName(value: Node | undefined): string | undefined {
  const node = unwrapped(value);
  const object = nameOf(child(node, 'object'));
  const member = memberOf(node);
  return object === undefined || member === undefined ? nameOf(node) : `${object}.${member}`;
}

/** Scripts and comments, to pass over them, or a `<style>` block. */
const BLOCKS =
  /<script(?:\s(?:"[^"]*"|'[^']*'|[^>"'])*)?>[\s\S]*?<\/script\s*>|<!--[\s\S]*?-->|(?<open><style(?:\s(?:"[^"]*"|'[^']*'|[^>"'])*)?>)(?<css>[\s\S]*?)(?<close><\/style\s*>)/gu;

/** Parses the file; styles Svelte cannot read (SCSS, before a preprocessor) are blanked. */
function parseFile(code: string, filename: string, parse: Parse): unknown {
  try {
    return parse(code, { filename, modern: true });
  } catch (error) {
    const blanked = code.replaceAll(
      BLOCKS,
      (match: string, open: string | undefined, css: string, close: string) =>
        open === undefined ? match : `${open}${css.replaceAll(/[^\r\n]/gu, ' ')}${close}`,
    );
    if (blanked === code) throw error;
    return parse(blanked, { filename, modern: true });
  }
}

const statements = (script: unknown): Node[] =>
  isNode(script) ? nodes(child(script, 'content')?.['body']) : [];

/** Reads the file, or returns undefined when it has no meta (a plain component). */
export function parseSvelteStories(
  code: string,
  filename: string,
  parse: Parse,
): SvelteStories | undefined {
  const root = parseFile(code, filename, parse);
  if (!isRecord(root)) return undefined;
  const call = findMetaCall(statements(root['module']));
  if (call === undefined) {
    // Reports the old components (imported in the instance script) and a misplaced `defineMeta`.
    if (findMetaCall(statements(root['instance'])) !== undefined)
      throw new Error('defineMeta() must be called in <script module>, not in <script>');
    return undefined;
  }
  const props = new Map(
    nodes(unwrapped(call.argument)?.['properties']).flatMap((p) => {
      const key = nameOf(child(p, 'key')) ?? stringOf(child(p, 'key'));
      const value = p.type === 'Property' ? child(p, 'value') : undefined;
      return key === undefined || value === undefined ? [] : [[key, value] as const];
    }),
  );
  const top = fragment(root['fragment']);
  const file: FileFacts = {
    code,
    component: tagName(props.get('component')),
    render: nameOf(unwrapped(props.get('render'))),
    snippets: new Map(
      top.flatMap((n) => {
        const name = n.type === 'SnippetBlock' ? snippetName(n) : undefined;
        return name === undefined ? [] : [[name, n] as const];
      }),
    ),
  };
  const tags = props.get('tags');
  return {
    meta: {
      title: metaString(props, 'title'),
      id: metaString(props, 'id'),
      tags: [
        ...(tags === undefined ? [] : stringsOf(tags, '`tags` of the meta')),
        ...(props.has('play') ? ['play-fn'] : []),
      ],
      description: jsDocBefore(code, call.declaration.start),
    },
    stories: readStories(top, call.story, call.importSource === undefined, file),
    call,
  };
}
