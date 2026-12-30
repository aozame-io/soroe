/** Shows where the words of a search are on a docs page: marks them and scrolls to the first one. */
import type { Reveal, ToPreview } from '../../shared/channel/channel';
import { compose, fold } from '../../shared/search/parts';
import type { Controller } from './controller';
import { mustFind } from './dom';

const NAME = 'soroe-search';

// Not in styles.css: Bun's CSS parser reports the selector as unknown on every build
const STYLE = `::highlight(${NAME}) { color: var(--soroe-text); background: var(--soroe-warning-soft); }`;
let sheet: CSSStyleSheet | undefined;

function mark(ranges: Range[]): void {
  // Browsers without the highlight API still scroll
  if (ranges.length === 0 || !('highlights' in CSS)) return;
  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    // oxlint-disable-next-line node/no-sync -- ブラウザーの API（1 行の CSS を読むだけ）
    sheet.replaceSync(STYLE);
    document.adoptedStyleSheets.push(sheet);
  }
  CSS.highlights.set(NAME, new Highlight(...ranges));
}

const squeeze = (text: string | null): string =>
  fold(compose((text ?? '').replaceAll(/\s+/gu, ' ').trim()));

/** Not the page's own text (a story on it), or not on screen. */
const SKIPPED = '.docs-story, script, style, [hidden], details:not([open]) > :not(summary)';

function rangesOf(root: Element, words: readonly string[]): Range[] {
  const ranges: Range[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  // oxlint-disable-next-line no-restricted-syntax -- a TreeWalker is read node by node
  while (walker.nextNode() !== null) {
    const node = walker.currentNode;
    const text = fold(node.textContent ?? '');
    if (!words.some((w) => text.includes(w))) continue;
    if (node.parentElement?.closest(SKIPPED) !== null) continue;
    words.forEach((word) => {
      // oxlint-disable-next-line no-restricted-syntax -- the next place is looked for behind the one before
      for (let i = text.indexOf(word); i !== -1; i = text.indexOf(word, i + word.length)) {
        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + word.length);
        ranges.push(range);
      }
    });
  }
  return ranges;
}

/** The heading, or the name in a table of props, that says `under`. */
function placeOf(root: Element, under: string): Element | undefined {
  if (under === '') return undefined;
  const wanted = squeeze(under);
  return [...root.querySelectorAll('h1, h2, h3, h4, h5, h6, td:first-child code')].find(
    (el) => el.closest(SKIPPED) === null && squeeze(el.textContent) === wanted,
  );
}

const isAtOrAfter = (range: Range, place: Element): boolean =>
  place.contains(range.startContainer) ||
  (place.compareDocumentPosition(range.startContainer) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

function clear(): void {
  if ('highlights' in CSS) CSS.highlights.delete(NAME);
}

function reveal(root: Element, { words, under }: Pick<Reveal, 'words' | 'under'>): void {
  const ranges = rangesOf(root, words);
  mark(ranges);
  const place = placeOf(root, under);
  const first =
    place === undefined
      ? ranges[0]?.startContainer.parentElement
      : (ranges.find((r) => isAtOrAfter(r, place))?.startContainer.parentElement ?? place);
  first?.scrollIntoView({ block: 'center', behavior: 'instant' });
}

type Selection = Extract<ToPreview, { type: 'selectStory' }>;

/** Selects an entry, and then shows what the manager asks for there, unless another was selected meanwhile. */
export function revealing(
  controller: Pick<Controller, 'select'>,
): (msg: Selection) => Promise<void> {
  let selection = 0;
  return async (msg) => {
    selection += 1;
    const mine = selection;
    clear();
    await controller.select(msg.id, msg.viewMode, msg, msg.globals);
    if (msg.reveal !== undefined && mine === selection) reveal(mustFind('#docs-root'), msg.reveal);
  };
}
