/** Reads the `<Story>` elements of a Svelte stories file: names, tags, `extend`, and their source. */
import { storyNameToExportName } from '../../story/svelteCsf/names';
import {
  type Attributes,
  attributesOf,
  dedent,
  expressionOf,
  fragment,
  isBlank,
  nameOf,
  type Node,
  snippetName,
  stringsOf,
  textAttribute,
  unwrapped,
} from './ast';

export type SvelteStory = {
  exportName: string;
  name?: string | undefined;
  /** Its own tags: those of the stories it extends come before them. */
  tags: string[];
  /** The export name of the story it extends (`extend`). */
  parent?: string | undefined;
  /** The HTML comment above `<Story>`. */
  description?: string | undefined;
  /** What the story renders, as written: the text of the generated snippet. */
  rawCode: string;
};

const transpiler = new Bun.Transpiler({ loader: 'js' });

/** Whether a story can be exported under this name: reserved words (`default`) cannot. */
function isVariable(name: string): boolean {
  if (!/^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u.test(name)) return false;
  try {
    // oxlint-disable-next-line node/no-sync -- 数文字の構文チェックだけ
    transpiler.transformSync(`var ${name}`);
    return true;
  } catch {
    return false;
  }
}

export type FileFacts = {
  code: string;
  /** The `component` of the meta, when it is a plain name. */
  component: string | undefined;
  /** `render` of the meta: the name of the default snippet. */
  render: string | undefined;
  /** Snippets at the root of the file. */
  snippets: Map<string, Node>;
};

function sliceOf(code: string, list: Node[]): string {
  const [first] = list;
  const last = list.at(-1);
  return first === undefined || last === undefined ? '' : dedent(code.slice(first.start, last.end));
}

/** A `<Story>` as found in the markup. */
type Element = {
  attributes: Attributes;
  /** Its children; none when there is only white space. */
  content: Node[];
  /** The HTML comment right above it. */
  comment: Node | undefined;
};

const isTemplate = (n: Node): boolean => n.type === 'SnippetBlock' && snippetName(n) === 'template';

/** Whether a story shows something of its own, rather than what the story it extends shows. */
const hasContent = ({ attributes, content }: Element): boolean =>
  attributes.has('children') ||
  attributes.has('template') ||
  content.some(
    (n) =>
      n.type !== 'Comment' &&
      !isBlank(n) &&
      (n.type !== 'SnippetBlock' || isTemplate(n) || snippetName(n) === 'children'),
  );

/** `asChild`, `asChild={true}`; `asChild={false}` turns off the one of the extended story. */
function asChildOf(chain: readonly Element[]): boolean {
  const attribute = chain.map((e) => e.attributes.get('asChild')).find((a) => a !== undefined);
  const value = expressionOf(attribute);
  return attribute !== undefined && !(value?.type === 'Literal' && value['value'] === false);
}

/**
 * What the story renders, as written (step by step as Storybook's `getStoryContentRawCode`).
 * `chain`: the story, then the one it extends, and so on.
 */
function rawCodeOf(chain: readonly [Element, ...Element[]], file: FileFacts): string {
  const { code, component, render, snippets } = file;
  const { attributes, content } = chain.find(hasContent) ?? chain[0];
  const shared = [nameOf(unwrapped(expressionOf(attributes.get('template')))), render]
    .map((name) => (name === undefined ? undefined : snippets.get(name)))
    .find((s) => s !== undefined);
  const snippet = content.find(isTemplate) ?? (content.length === 0 ? shared : undefined);
  if (snippet !== undefined) return sliceOf(code, fragment(snippet['body']));
  if (content.length === 0) return component === undefined ? '' : `<${component} {...args} />`;
  const children = sliceOf(code, content);
  if (asChildOf(chain) || component === undefined) return children;
  return `<${component} {...args}>\n${children.replaceAll(/^(?=.)/gmu, '  ')}\n</${component}>`;
}

/** Everything about a story but what depends on the others. */
type Own = Omit<SvelteStory, 'rawCode' | 'parent'> & { element: Element; label: string };

function readStory(element: Element): Own {
  const { attributes, content, comment } = element;
  const name = textAttribute(attributes, 'name');
  const exportName =
    textAttribute(attributes, 'exportName') ??
    (name === undefined ? undefined : storyNameToExportName(name));
  if (exportName === undefined || exportName === '')
    throw new Error('every <Story> needs a `name` or an `exportName`');
  const label = `<Story name="${name ?? exportName}">`;
  if (!isVariable(exportName))
    throw new Error(`"${exportName}" is not a valid export name: set \`exportName\` on ${label}`);
  const hasChildren = attributes.has('children') || content.length > 0;
  if (attributes.has('template') && hasChildren)
    throw new Error(`${label} has both a \`template\` and children`);
  if (attributes.has('asChild') && (attributes.has('template') || content.some(isTemplate)))
    throw new Error(`${label} has both \`asChild\` and a \`template\``);
  if (attributes.has('asChild') && !hasChildren && !attributes.has('extend'))
    throw new Error(`${label} has \`asChild\` but no children`);
  const tags = attributes.get('tags');
  const text = comment?.['data'];
  return {
    element,
    label,
    exportName,
    name,
    tags: [
      ...(tags === undefined ? [] : stringsOf(expressionOf(tags), `\`tags\` of ${label}`)),
      ...(attributes.has('play') ? ['play-fn'] : []),
    ],
    description: typeof text === 'string' && text.trim() !== '' ? dedent(text) : undefined,
  };
}

/** The story that `extend` names, by its `name` as in Storybook. */
function parentOf(story: Own, stories: readonly Own[], isFactory: boolean): Own | undefined {
  const { label, element } = story;
  const extend = textAttribute(element.attributes, 'extend');
  if (extend === undefined) return undefined;
  if (!isFactory)
    throw new Error(
      `${label} has \`extend\`, which needs \`preview.meta()\` instead of defineMeta()`,
    );
  const [parent, other] = stories.filter((s) => s.name !== undefined && s.name === extend);
  if (parent === undefined) {
    const { name } = stories.find((s) => s.exportName === extend) ?? {};
    const hint = name === undefined ? '' : `. Did you mean extend="${name}"?`;
    throw new Error(`${label} extends "${extend}", but no story has that \`name\`${hint}`);
  }
  if (other !== undefined)
    throw new Error(`${label} extends "${extend}", but more than one story has that \`name\``);
  return parent;
}

/** A story, then the one it extends, and so on. */
function chainOf<T>(story: T, parents: ReadonlyMap<T, T>): [T, ...T[]] {
  const chain: [T, ...T[]] = [story];
  // oxlint-disable-next-line no-restricted-syntax -- climbs from story to story to the one it began with
  for (let p = parents.get(story); p !== undefined; p = parents.get(p)) {
    if (chain.includes(p)) throw new Error('stories extend each other in a cycle');
    chain.push(p);
  }
  return chain;
}

/** The tags of a story in the index: those of the stories it extends, then its own. */
export function allTags(story: SvelteStory, stories: readonly SvelteStory[]): string[] {
  const parent = stories.find((s) => s.exportName === story.parent);
  return [...(parent === undefined ? [] : allTags(parent, stories)), ...story.tags];
}

/** The `<Story>` elements at the root of the file or inside plain HTML elements. */
function findStories(siblings: readonly Node[], story: string): Element[] {
  return siblings.flatMap((node, i) => {
    if (node.type === 'RegularElement') return findStories(fragment(node['fragment']), story);
    if (node.type !== 'Component' || node['name'] !== story) return [];
    const above = siblings.slice(0, i).findLast((n) => !isBlank(n));
    const content = fragment(node['fragment']);
    return [
      {
        attributes: attributesOf(node),
        content: content.every(isBlank) ? [] : content,
        comment: above?.type === 'Comment' ? above : undefined,
      },
    ];
  });
}

/** Every story of the file, in its order. `isFactory`: made by `preview.meta()`. */
export function readStories(
  markup: readonly Node[],
  storyTag: string,
  isFactory: boolean,
  file: FileFacts,
): SvelteStory[] {
  const own = findStories(markup, storyTag).map(readStory);
  const twice = own.find((s, i) => own.findIndex((o) => o.exportName === s.exportName) !== i);
  if (twice !== undefined)
    throw new Error(
      `two stories have the export name "${twice.exportName}": set \`exportName\` on one of them`,
    );
  const parents = new Map(
    own.flatMap((s) => {
      const parent = parentOf(s, own, isFactory);
      return parent === undefined ? [] : [[s, parent] as const];
    }),
  );
  return own.map((story): SvelteStory => {
    const { exportName, name, tags, description } = story;
    const [first, ...rest] = chainOf(story, parents);
    return {
      exportName,
      name,
      tags,
      description,
      parent: parents.get(story)?.exportName,
      rawCode: rawCodeOf([first.element, ...rest.map((s) => s.element)], file),
    };
  });
}
