/**
 * Table of contents of a docs page (`parameters.docs.toc`), as Storybook draws it with tocbot: a
 * column beside the page that lists its headings (`h3` by default) and marks the one in view.
 */
import { readAnnotations } from '../../shared/csf/annotations';
import { isRecord, stringOr } from '../../shared/guards';
import { currentLocale, t } from '../common/i18n';
import { jumpTo } from '../common/jump';

import s from './toc.module.css';

export type TocParameters = {
  /** Where to look for headings (default: the docs page). */
  contentsSelector?: string | undefined;
  /** Keeps the empty column (the page layout stays the same) but lists nothing. */
  disable?: boolean;
  /** Headings to list (default `h3`). */
  headingSelector?: string | undefined;
  /** Headings to leave out (default `.docs-story *, .skip-toc`). */
  ignoreSelector?: string | undefined;
  /** Shown above the list; without it the list has a title for screen readers only. */
  title?: string | null;
};

function docsToc(annotations: unknown): unknown {
  const { docs } = readAnnotations(annotations).parameters;
  return isRecord(docs) ? docs['toc'] : undefined;
}

/** `parameters.docs.toc` of the stories file, else of the preview: `true` or an object turns it on. */
export function tocParameters(
  preview: unknown,
  meta: unknown,
  /** `parameters.docs.translate` for the title. */
  translateTitle: (title: string) => string | undefined = () => undefined,
): TocParameters | undefined {
  const toc = docsToc(meta) ?? docsToc(preview);
  if (toc === true) return {};
  if (!isRecord(toc)) return undefined;
  const title = stringOr(toc['title']);
  return {
    contentsSelector: stringOr(toc['contentsSelector']),
    disable: toc['disable'] === true,
    headingSelector: stringOr(toc['headingSelector']),
    ignoreSelector: stringOr(toc['ignoreSelector']),
    title: title === undefined ? null : (translateTitle(title) ?? title),
  };
}

// Story contents are never part of the page's outline
const IN_STORY = '.docs-story *, [data-mdx-component] *';

type Item = { heading: HTMLElement; level: number; link: HTMLAnchorElement };

function link(heading: HTMLElement): HTMLAnchorElement {
  const a = document.createElement('a');
  a.className = s['toc-link'] ?? '';
  a.href = `#${heading.id}`;
  a.textContent = heading.textContent;
  if (heading.lang !== '') a.lang = heading.lang;
  a.addEventListener('click', (e) => {
    e.preventDefault();
    jumpTo(heading);
  });
  return a;
}

/** Nested lists by heading level, as tocbot builds them. */
function list(items: Item[]): HTMLUListElement {
  const root = document.createElement('ul');
  const stack: { level: number; ul: HTMLUListElement; last?: HTMLLIElement }[] = [
    { level: items[0]?.level ?? 0, ul: root },
  ];
  items.forEach((item) => {
    let top = stack.at(-1);
    // oxlint-disable-next-line no-restricted-syntax -- goes back up as many levels as the heading says
    while (top !== undefined && item.level < top.level && stack.length > 1) {
      stack.pop();
      top = stack.at(-1);
    }
    if (top === undefined) return;
    if (item.level > top.level && top.last !== undefined) {
      const ul = document.createElement('ul');
      top.last.append(ul);
      top = { level: item.level, ul };
      stack.push(top);
    }
    const li = document.createElement('li');
    li.append(item.link);
    top.ul.append(li);
    top.last = li;
  });
  return root;
}

function headings(article: HTMLElement, p: TocParameters): HTMLElement[] {
  const scope =
    p.contentsSelector === undefined
      ? article
      : (article.ownerDocument.querySelector<HTMLElement>(p.contentsSelector) ?? article);
  const ignore = p.ignoreSelector ?? '.docs-story *, .skip-toc';
  return [...scope.querySelectorAll<HTMLElement>(p.headingSelector ?? 'h3')].filter(
    (h) => !h.matches(ignore) && !h.matches(IN_STORY),
  );
}

/** Marks the last heading above the top of the view (tocbot's `is-active-li`). */
function follow(items: Item[]): () => void {
  const update = (): void => {
    let current: Item | undefined;
    items.forEach((item) => {
      if (item.heading.getBoundingClientRect().top <= 40) current = item;
    });
    current ??= items[0];
    items.forEach((item) => {
      item.link.setAttribute('aria-current', String(item === current));
    });
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  return () => {
    window.removeEventListener('scroll', update);
  };
}

/**
 * Puts the page in a two-column layout with its table of contents. Returns the cleanup (stops
 * following the scroll).
 */
export function addTableOfContents(article: HTMLElement, p: TocParameters): () => void {
  const layout = document.createElement('div');
  layout.className = s['with-toc'] ?? '';
  article.replaceWith(layout);
  const aside = document.createElement('aside');
  aside.className = s['toc'] ?? '';
  layout.append(article, aside);
  if (p.disable === true) return () => undefined;

  const items = headings(article, p)
    .filter((h) => h.id !== '')
    .map((heading) => ({ heading, level: Number(heading.tagName.slice(1)), link: link(heading) }));
  const title = document.createElement('h2');
  title.id = 'table-of-contents';
  title.className = (typeof p.title === 'string' ? s['toc-title'] : s['sr-only']) ?? '';
  title.textContent = p.title ?? t('Table of contents');
  if (typeof p.title !== 'string') title.lang = currentLocale();
  const nav = document.createElement('nav');
  nav.setAttribute('aria-labelledby', title.id);
  nav.append(title, list(items));
  aside.append(nav);
  return follow(items);
}
