/**
 * Turns a `*.stories.svelte` file into a CSF module: the component compiled by Svelte, followed by
 * one export per `<Story>` and, for `defineMeta()`, a default export (the object given to it).
 * Called by the Svelte bundler plugin (src/compile/plugins/svelte.ts).
 */
import { ownPath } from '../../shared/ownPaths';
import type { StaticStory } from '../../story/svelteCsf/runtime';
import type { MetaCall } from './metaCall';
import { parseSvelteStories, type Parse } from './parse';

const META = '__soroe_meta';
const STORIES = '__soroe_stories';

export const isStoriesFile = (path: string): boolean => path.endsWith('.stories.svelte');

/**
 * The source with the meta in a variable that the exports can use, and with `defineMeta` from this
 * folder. The added code shares the line of the call, so that the lines below keep their numbers.
 */
function withMeta(code: string, call: MetaCall): string {
  const { importSource, declaration, init, argument, metaName } = call;
  const hoisted = importSource === undefined ? init : argument;
  // `const meta = preview.meta({ … })` has a name already
  if (metaName !== undefined) return code;
  return [
    ...(importSource === undefined
      ? [code.slice(0, declaration.start)]
      : [
          code.slice(0, importSource.start),
          JSON.stringify(ownPath('#internal/story/svelteCsf/index')),
          code.slice(importSource.end, declaration.start),
        ]),
    `const ${META} = ${code.slice(hoisted.start, hoisted.end)}; `,
    code.slice(declaration.start, hoisted.start),
    META,
    code.slice(hoisted.end),
  ].join('');
}

/** Svelte's output has one default export, the component, after everything the markup needs. */
const COMPONENT = /^export default function (?<name>[\w$]+)/gmu;

export function compileSvelteStories(
  source: string,
  path: string,
  parse: Parse,
  compile: (code: string) => string,
): string {
  const found = parseSvelteStories(source, path, parse);
  if (found === undefined) return compile(source);
  const js = compile(withMeta(source, found.call));
  const component = [...js.matchAll(COMPONENT)].at(-1);
  const name = component?.groups?.['name'];
  if (component === undefined || name === undefined)
    throw new Error(`${path}: Svelte compiled the stories to a module without a component`);
  const statics: Record<string, StaticStory> = Object.fromEntries(
    found.stories.map(({ exportName, ...story }) => [exportName, story]),
  );
  const factory = found.call.importSource === undefined;
  const meta = found.call.metaName ?? META;
  const { description } = found.meta;
  const runtime = JSON.stringify(ownPath('#internal/story/svelteCsf/runtime'));
  const exports = found.stories.map((s) => s.exportName);
  return [
    js.slice(0, component.index),
    js.slice(component.index + 'export default '.length),
    `\nimport { createRuntimeStories as __soroe_create } from ${runtime};`,
    `\nconst ${STORIES} = __soroe_create(${name}, ${meta}, ${JSON.stringify(statics)}, ${JSON.stringify(description)});`,
    // CSF Factories find the meta through the stories
    ...(factory ? [] : [`\nexport default ${meta};`]),
    `\nexport const __namedExportsOrder = ${JSON.stringify(exports)};`,
    // Aliased, so that a story may have the name of a component the file imports.
    ...exports.map((e, i) => `\nconst __soroe_story${i} = ${STORIES}[${JSON.stringify(e)}];`),
    `\nexport { ${exports.map((e, i) => `__soroe_story${i} as ${e}`).join(', ')} };\n`,
  ].join('');
}
