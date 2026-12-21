import type { IndexEntry } from '../../types';
/**
 * Doc blocks for MDX pages, named like Storybook's (`import { Meta, Canvas } from 'soroe/blocks'`).
 *
 * ```mdx
 * import * as ButtonStories from './Button.stories';
 *
 * <Meta of={ButtonStories} />
 * # Button
 * <Canvas of={ButtonStories.Primary} />
 * <ArgTypes of={ButtonStories} />
 * ```
 */
import { dedent, highlightInto } from '../highlight';
import { block } from './jsx-runtime';
import { activeScope, type Resolved } from './scope';

type Of = { of?: unknown };

function el(tag: string, className: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function problem(message: string): HTMLElement {
  return el('pre', 'soroe-docs-error', message);
}

function resolved(of: unknown, what: string): Resolved | HTMLElement {
  const r = activeScope().resolve(of);
  return (
    r ??
    problem(
      `${what}: could not find the story for "of". Import the stories file with \`import * as X from './X.stories'\`.`,
    )
  );
}

/** The story an `of` points to; for a CSF file (or no `of`), its first story. */
function storyOf(of: unknown, what: string): IndexEntry | HTMLElement {
  const r = resolved(of, what);
  if (r instanceof HTMLElement) return r;
  if (r.kind === 'story') return r.entry;
  return r.stories[0] ?? problem(`${what}: ${r.title} has no stories.`);
}

/** Attaches the page to a stories file. Renders nothing. */
export const Meta = block((props: Of & { title?: string; name?: string }): Node => {
  if (props.of !== undefined) activeScope().attach(props.of);
  return document.createDocumentFragment();
});

export const Title = block((props: { children?: unknown }): Node => {
  const scope = activeScope();
  const h1 = el('h1', 'soroe-docs-title');
  if (typeof props.children === 'string') h1.textContent = props.children;
  else {
    const r = scope.resolve(undefined);
    h1.textContent = (r?.kind === 'csf' ? r.title : scope.entry.title).split('/').at(-1) ?? '';
  }
  return h1;
});

export const Subtitle = block((props: { children?: unknown }): Node =>
  el('p', 'soroe-docs-subtitle', typeof props.children === 'string' ? props.children : ''),
);

/** JSDoc of the story / component (rendered to HTML at index time). */
export const Description = block((props: Of): Node => {
  const scope = activeScope();
  const r = scope.resolve(props.of);
  const html = r?.kind === 'story' ? r.entry.description : scope.entry.description;
  const wrap = el('div', 'soroe-docs-desc');
  // HTML produced by Bun.markdown at index time from the project's own comments (GFM tag filter on).
  wrap.innerHTML = html ?? '';
  return wrap;
});

/** Story with its name, description and "Show code". */
export const Canvas = block((props: Of & { sourceState?: 'hidden' | 'shown' }): Node => {
  const story = storyOf(props.of, '<Canvas>');
  if (story instanceof HTMLElement) return story;
  return activeScope().story(story, { heading: false, source: props.sourceState !== 'hidden' });
});

/** Just the rendered story. */
export const Story = block((props: Of): Node => {
  const story = storyOf(props.of, '<Story>');
  if (story instanceof HTMLElement) return story;
  return activeScope().story(story, { heading: false, source: false });
});

/** First story of the attached file. */
export const Primary = block((): Node => {
  const story = storyOf(undefined, '<Primary>');
  if (story instanceof HTMLElement) return story;
  return activeScope().story(story, { heading: false });
});

/** Every story of the attached file except the first, each with a heading. */
export const Stories = block((props: { title?: string; includePrimary?: boolean }): Node => {
  const scope = activeScope();
  const r = scope.resolve(undefined);
  if (r?.kind !== 'csf') return problem('<Stories>: add <Meta of={...} /> first.');
  const out = document.createDocumentFragment();
  const stories = props.includePrimary === true ? r.stories : r.stories.slice(1);
  if (stories.length > 0) out.append(el('h2', '', props.title ?? 'Stories'));
  for (const s of stories) out.append(scope.story(s, {}));
  return out;
});

/** Args table. Same as `<Controls>` here: values are edited in the story's Controls panel. */
export const ArgTypes = block((props: Of): Node => {
  const story = storyOf(props.of, '<ArgTypes>');
  return story instanceof HTMLElement ? story : activeScope().argsTable(story);
});

/** Storybook's interactive table; here the same table as `<ArgTypes>` (edit values in the Controls panel). */
export const Controls = block((props: Of): Node => ArgTypes(props));

export const Source = block((props: Of & { code?: string; language?: string }): Node => {
  let { code } = props;
  if (code === undefined) {
    const story = storyOf(props.of, '<Source>');
    if (story instanceof HTMLElement) return story;
    code = activeScope().source(story);
  }
  const pre = el('pre', 'soroe-docs-code');
  pre.append(
    highlightInto(el('code', `language-${props.language ?? 'tsx'}`, ''), dedent(code ?? '')),
  );
  return pre;
});

export {
  ColorItem,
  ColorPalette,
  IconGallery,
  IconItem,
  Typeset,
  Unstyled,
  Wrapper,
  type Colors,
  type TypesetProps,
} from './designBlocks';
export { Anchor, anchorBlockIdFromId, Heading, Markdown, Subheading } from './textBlocks';
export type { TocParameters } from '../preview/toc';
