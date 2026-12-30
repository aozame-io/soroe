/** Doc blocks for text: Heading, Subheading, Anchor and Markdown, as in Storybook. */
import { dedent, highlightInto } from '../../common/highlight';
import { t } from '../../common/i18n';
import { jumpTo } from '../../common/jump';
import { append, block } from '../../mdx/jsx-runtime';
import { activeScope } from '../../mdx/scope';
import { slugHeadings, type Slugger } from '../../mdx/slugs';
import { copyButton } from '../docsParts';
import { toError } from '../dom';
import { loadMarkdown } from '../libraries';

import s from '../docs.module.css';

type HeadingProps = { children?: unknown; disableAnchor?: boolean };

function heading(tag: 'h2' | 'h3', props: HeadingProps): HTMLElement {
  const node = document.createElement(tag);
  append(node, props.children);
  if (props.disableAnchor !== true && typeof props.children === 'string')
    node.id = activeScope().slugger.slug(props.children);
  return node;
}

/** An `<h2>` with an id from its text (the table of contents and links use it). */
export const Heading = block((props: HeadingProps): Node => heading('h2', props));

/** An `<h3>` with an id from its text. */
export const Subheading = block((props: HeadingProps): Node => heading('h3', props));

/** The id Storybook gives the anchor of a story on a docs page. */
export const anchorBlockIdFromId = (storyId: string): string => `anchor--${storyId}`;

/** Wraps its children in the element a link to the story (`#anchor--<id>`) scrolls to. */
export const Anchor = block((props: { storyId: string; children?: unknown }): Node => {
  const node = document.createElement('div');
  node.id = anchorBlockIdFromId(props.storyId);
  node.className = 'sb-anchor';
  append(node, props.children);
  return node;
});

const NOT_A_STRING = `The Markdown block only accepts children as a single string. Wrap the text in a template string:

<Markdown>
{\`
  # Some heading
  A paragraph
\`}
</Markdown>`;

async function renderMarkdown(target: HTMLElement, text: string, slugger: Slugger): Promise<void> {
  try {
    const { Marked } = await loadMarkdown();
    // Markdown written by the project itself, as in an MDX page (Storybook renders its HTML too)
    target.innerHTML = await new Marked({ gfm: true }).parse(dedent(text));
    target.querySelectorAll<HTMLElement>('pre > code').forEach((code) => {
      highlightInto(code, code.textContent);
    });
    slugHeadings(target, slugger);
  } catch (error) {
    target.textContent = toError(error).message;
    target.className = s['docs-error'] ?? '';
  }
}

/**
 * The fenced code of an MDX page that names its language (```` ```tsx ````), as a `<Source>`:
 * highlighted, with a button that copies it. Code inside a story is the story's own.
 */
export function highlightFences(root: HTMLElement): void {
  const boxed = s['docs-code-block'] ?? '';
  root.querySelectorAll<HTMLElement>('pre > code[class*="language-"]').forEach((code) => {
    const pre = code.parentElement;
    // Not what a `<Source>` or a story wrote
    if (pre === null || code.closest(`.${boxed}, .sb-unstyled`) !== null) return;
    const text = code.textContent.replace(/\n$/u, '');
    highlightInto(code, text);
    const wrap = document.createElement('div');
    wrap.className = boxed;
    pre.replaceWith(wrap);
    wrap.append(pre, copyButton(text, t('Copy code')));
  });
}

/** Renders a Markdown string (for example a README imported as text). */
export const Markdown = block((props: { children?: unknown }): Node => {
  const out = document.createElement('div');
  out.dataset['part'] = 'markdown';
  if (props.children === undefined || props.children === '') return out;
  if (typeof props.children !== 'string') throw new TypeError(NOT_A_STRING);
  const scope = activeScope();
  scope.pending(renderMarkdown(out, props.children, scope.slugger));
  return out;
});

type HeaderMdxProps = { as?: string; id?: string; children?: unknown };

/** Storybook's MDX heading (`<HeaderMdx as="h2" id="...">`): the heading with a link to itself. */
export const HeaderMdx = block((props: HeaderMdxProps): Node => {
  const node = document.createElement(props.as ?? 'h1');
  const { id } = props;
  if (id !== undefined) {
    node.id = id;
    const link = document.createElement('a');
    link.className = 'sbdocs-anchor';
    link.href = `#${id}`;
    link.target = '_self';
    link.tabIndex = -1;
    link.setAttribute('aria-hidden', 'true');
    node.append(link);
  }
  append(node, props.children);
  return node;
});

/** Storybook's MDX link: `#id` scrolls on the page, anything else is a plain link. */
export const AnchorMdx = block((props: { href?: string; children?: unknown }): Node => {
  const link = document.createElement('a');
  const { href } = props;
  if (href !== undefined) link.href = href;
  if (href?.startsWith('#') === true) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      jumpTo(document.querySelector(`#${CSS.escape(href.slice(1))}`));
    });
  }
  append(link, props.children);
  return link;
});
