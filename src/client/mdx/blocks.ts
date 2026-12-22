import type { IndexEntry } from '../../types';
/**
 * Doc blocks for MDX pages, named like Storybook's (`import { Meta, Canvas } from '@soroe/soroe/blocks'`).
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
import { t } from '../i18n';
import type { TableSettings } from '../preview/argTypesTables';
import { componentDescription, sourceShown, subtitleOf } from '../preview/docs';
import type { StoryFrame } from '../preview/docsFrame';
import { type CanvasAction, copyButton } from '../preview/docsParts';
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

/**
 * Storybook's `useOf`: what `of` points to (`'meta'`, `'story'` and `'component'` mean the attached
 * file), as `{ type: 'story', story }` or `{ type: 'meta', csfFile, preparedMeta }`. Works in an
 * MDX page and in the project's React doc blocks.
 */
export const useOf = (of: unknown, validTypes?: readonly string[]): unknown =>
  activeScope().useOf(of, validTypes);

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

type MetaOf = { preparedMeta: { parameters: Record<string, unknown>; component?: unknown } };

/** The CSF file an `of` (or the page) is attached to, as `useOf` gives it; none on a page alone. */
function metaOf(of: unknown): MetaOf | undefined {
  try {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- useOf('meta') の形（docsOf.ts）
    return activeScope().useOf(of ?? 'meta', ['meta']) as MetaOf;
  } catch {
    return undefined;
  }
}

/** The text given, else the meta's `componentSubtitle` / `docs.subtitle` (as Storybook). */
export const Subtitle = block((props: Of & { children?: unknown }): Node => {
  const text =
    typeof props.children === 'string'
      ? props.children
      : subtitleOf(metaOf(props.of)?.preparedMeta.parameters ?? {});
  return el('p', 'soroe-docs-subtitle', text ?? '');
});

/**
 * A story's JSDoc, or the component's description (`docs.description.component`, the meta's JSDoc,
 * else docgen's), as Storybook's `<Description />`.
 */
export const Description = block((props: Of): Node => {
  const scope = activeScope();
  const r = scope.resolve(props.of);
  const meta = r?.kind === 'story' ? undefined : metaOf(props.of);
  if (meta !== undefined) {
    const { parameters, component } = meta.preparedMeta;
    return (
      componentDescription(parameters, component, scope.entry.description) ??
      el('div', 'soroe-docs-desc')
    );
  }
  const html = r?.kind === 'story' ? r.entry.description : scope.entry.description;
  const wrap = el('div', 'soroe-docs-desc');
  // HTML produced by Bun.markdown at index time from the project's own comments (GFM tag filter on).
  wrap.innerHTML = html ?? '';
  return wrap;
});

type CanvasProps = Of & {
  /**
   * As Storybook: `'hidden'` "Show code" closed, `'shown'` open, `'none'` no code. Defaults to
   * `parameters.docs.canvas.sourceState`.
   */
  sourceState?: 'hidden' | 'shown' | 'none';
  additionalActions?: readonly CanvasAction[];
  /** Props of the `<Story>` inside: `{ inline, height }`. */
  story?: StoryFrame;
};

/** The story with "Show code" (and the buttons in `additionalActions`). */
export const Canvas = block((props: CanvasProps): Node => {
  const story = storyOf(props.of, '<Canvas>');
  if (story instanceof HTMLElement) return story;
  const { sourceState, additionalActions, story: frame } = props;
  return activeScope().story(story, {
    heading: false,
    frame,
    ...(sourceState === undefined ? {} : { source: sourceShown(sourceState) }),
    ...(additionalActions === undefined ? {} : { actions: additionalActions }),
  });
});

/**
 * Just the rendered story. `inline={false}` renders it in an iframe of its own, `height` sets its
 * (minimum) height; both default to `parameters.docs.story`.
 */
export const Story = block((props: Of & StoryFrame): Node => {
  const story = storyOf(props.of, '<Story>');
  if (story instanceof HTMLElement) return story;
  return activeScope().story(story, {
    heading: false,
    source: false,
    frame: { inline: props.inline, height: props.height },
  });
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
  if (stories.length > 0) out.append(el('h2', '', props.title ?? t('Stories')));
  for (const s of stories) out.append(scope.story(s, {}));
  return out;
});

/** The args table, to read. `include`, `exclude` and `sort` default to `parameters.docs.argTypes`. */
export const ArgTypes = block((props: Of & TableSettings): Node => {
  const story = storyOf(props.of, '<ArgTypes>');
  return story instanceof HTMLElement ? story : activeScope().argsTable(story, props);
});

/**
 * The args table with an input for each arg: the story renders again as the reader edits.
 * `include`, `exclude` and `sort` default to `parameters.docs.controls`.
 */
export const Controls = block((props: Of & TableSettings): Node => {
  const story = storyOf(props.of, '<Controls>');
  return story instanceof HTMLElement ? story : activeScope().controls(story, props);
});

export const Source = block((props: Of & { code?: string; language?: string }): Node => {
  let { code } = props;
  if (code === undefined) {
    const story = storyOf(props.of, '<Source>');
    if (story instanceof HTMLElement) return story;
    code = activeScope().source(story);
  }
  const text = dedent(code ?? '');
  const pre = el('pre', 'soroe-docs-code');
  pre.append(highlightInto(el('code', `language-${props.language ?? 'tsx'}`, ''), text));
  const wrap = el('div', 'soroe-docs-code-block');
  wrap.append(pre, copyButton(text, t('Copy code')));
  return wrap;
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
export {
  Anchor,
  AnchorMdx,
  anchorBlockIdFromId,
  HeaderMdx,
  Heading,
  Markdown,
  Subheading,
} from './textBlocks';
export type { TocParameters } from '../preview/toc';
