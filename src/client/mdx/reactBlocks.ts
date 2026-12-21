/**
 * Storybook's doc blocks for the project's own React components (`@storybook/addon-docs/blocks`
 * imported from a `.tsx` file, through `@soroe/soroe/storybook-compat`). They render soroe's blocks
 * (./blocks.ts) inside React; `useOf`, `HeaderMdx`, `AnchorMdx` and `DocsContainer` are as in
 * Storybook. MDX files get ./blocks.ts directly.
 */
import { createElement, useMemo, type ReactNode } from 'react';

import {
  Meta as domMeta,
  Title as domTitle,
  Subtitle as domSubtitle,
  Description as domDescription,
  Canvas as domCanvas,
  Story as domStory,
  Primary as domPrimary,
  Stories as domStories,
  ArgTypes as domArgTypes,
  Controls as domControls,
  Source as domSource,
  ColorPalette as domColorPalette,
  ColorItem as domColorItem,
  IconGallery as domIconGallery,
  IconItem as domIconItem,
  Typeset as domTypeset,
  Unstyled as domUnstyled,
  Wrapper as domWrapper,
  Heading as domHeading,
  Subheading as domSubheading,
  Anchor as domAnchor,
  Markdown as domMarkdown,
} from './blocks';
import { jsx } from './jsx-runtime';
import { DomNode } from './reactIslands';

type Props = Record<string, unknown>;

/** A soroe block as a React component: its DOM is built once, when it first renders. */
function fromDom<P>(blockFn: (props: P) => Node): (props: P) => ReactNode {
  function Block(props: P): ReactNode {
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- ブロックは最初の描画で 1 度だけ作る（ストーリーを 2 度載せない）
    const node = useMemo(() => jsx(blockFn, (props ?? {}) as Props), []);
    return createElement(DomNode, { node });
  }
  Block.displayName = blockFn.name;
  return Block;
}

export const Meta = fromDom(domMeta);
export const Title = fromDom(domTitle);
export const Subtitle = fromDom(domSubtitle);
export const Description = fromDom(domDescription);
export const Canvas = fromDom(domCanvas);
export const Story = fromDom(domStory);
export const Primary = fromDom(domPrimary);
export const Stories = fromDom(domStories);
export const ArgTypes = fromDom(domArgTypes);
export const Controls = fromDom(domControls);
export const Source = fromDom(domSource);
export const ColorPalette = fromDom(domColorPalette);
export const ColorItem = fromDom(domColorItem);
export const IconGallery = fromDom(domIconGallery);
export const IconItem = fromDom(domIconItem);
export const Typeset = fromDom(domTypeset);
export const Unstyled = fromDom(domUnstyled);
export const Wrapper = fromDom(domWrapper);
export const Heading = fromDom(domHeading);
export const Subheading = fromDom(domSubheading);
export const Anchor = fromDom(domAnchor);
export const Markdown = fromDom(domMarkdown);
export { anchorBlockIdFromId, useOf } from './blocks';

/** What `of` accepts (a CSF module, a story export, or `'meta'` / `'story'` / `'component'`). */
export type Of = unknown;

type HeaderProps = Props & { as?: string; id?: string; children?: ReactNode };

/** Storybook's MDX heading: the heading with a link to itself. */
export function HeaderMdx({ as = 'h1', id, children, ...rest }: HeaderProps): ReactNode {
  if (id === undefined) return createElement(as, rest, children);
  return createElement(
    as,
    { ...rest, id },
    createElement('a', {
      'aria-hidden': true,
      className: 'sbdocs-anchor',
      href: `#${id}`,
      target: '_self',
      tabIndex: -1,
    }),
    children,
  );
}

type AnchorProps = Props & { href?: string; target?: string; children?: ReactNode };

/** Storybook's MDX link: `#id` scrolls on the page, anything else is a plain link. */
export function AnchorMdx({ href, target, children, ...rest }: AnchorProps): ReactNode {
  if (href?.startsWith('#') === true) {
    return createElement(
      'a',
      {
        ...rest,
        href,
        onClick: (e: { preventDefault: () => void }) => {
          e.preventDefault();
          document
            .querySelector(`#${CSS.escape(href.slice(1))}`)
            ?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      children,
    );
  }
  return createElement('a', { ...rest, href, target }, children);
}

export type DocsContainerProps = { context: Record<string, unknown>; theme?: unknown };

/** Storybook's docs wrapper (`.sbdocs-wrapper` > `.sbdocs-content`) around the page. */
export function DocsContainer({
  children,
}: DocsContainerProps & { children?: ReactNode }): ReactNode {
  return createElement(
    'div',
    { className: 'sbdocs sbdocs-wrapper' },
    createElement('div', { className: 'sbdocs sbdocs-content' }, children),
  );
}

/** Storybook's MDX code: inline `code`, or a `<Source>` block for a fenced block (`language-*`). */
export function CodeOrSourceMdx({
  className,
  children,
  ...rest
}: Props & { className?: string; children?: ReactNode }): ReactNode {
  if (typeof className !== 'string' && (typeof children !== 'string' || !/[\n\r]/u.test(children)))
    return createElement('code', null, children);
  const language = className?.split('-')[1] ?? 'text';
  return createElement(Source, {
    language,
    code: typeof children === 'string' ? children : '',
    ...rest,
  });
}

/** `HeaderMdx` for each heading level, as Storybook passes them to MDX (`h1` … `h6`). */
export const HeadersMdx: Record<string, (props: HeaderProps) => ReactNode> = Object.fromEntries(
  ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((as) => [
    as,
    (props: HeaderProps): ReactNode => createElement(HeaderMdx, { as, ...props }),
  ]),
);

/** `<Story of={PRIMARY_STORY}>`: the first story of the file. */
export const PRIMARY_STORY = '^';
