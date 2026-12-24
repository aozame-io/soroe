/** From the document of the rich text editor to Markdown. */
import type { Node } from './pm';
import { line, type Reader } from './richWriteLine';

const indented = (text: string, first: string, rest: string): string =>
  text
    .split('\n')
    .map((each, at) => (at === 0 ? first + each : each === '' ? '' : rest + each))
    .join('\n');

function fenced(node: Node): string {
  const text = node.textContent;
  const longest = Math.max(
    2,
    ...[...text.matchAll(/^\s*(?<run>`+)/gmu)].map((found) => found.groups?.['run']?.length ?? 0),
  );
  const fence = '`'.repeat(longest + 1);
  const language = String(node.attrs['language']).replaceAll(/[\n`]/gu, '').trim();
  return `${fence}${language}\n${text}${text === '' ? '' : '\n'}${fence}`;
}

const isList = (node: Node): boolean =>
  node.type.name === 'bullet_list' || node.type.name === 'ordered_list';
const isEmpty = (node: Node, reader: Reader): boolean =>
  node.type.name === 'paragraph' && line(node, false, reader) === '';

/**
 * `## Title`. A heading with a line break in it cannot be written so: of the first two levels it is
 * written with a line of `=` or `-` below, and in a smaller one the break becomes a space.
 */
function heading(node: Node, reader: Reader): string {
  const level = Number(node.attrs['level']);
  const lines = level <= 2 ? line(node, false, reader) : '';
  if (lines.includes('\n')) return `${lines}\n${level === 1 ? '===' : '---'}`;
  return `${'#'.repeat(level)} ${line(node, true, reader)}`.trimEnd();
}

function childrenOf(node: Node): Node[] {
  const children: Node[] = [];
  node.forEach((child) => {
    children.push(child);
  });
  return children;
}

const onlyLists = (item: Node, reader: Reader): boolean =>
  childrenOf(item).every((child) => isList(child) || isEmpty(child, reader));

function list(node: Node, other: boolean, reader: Reader): string {
  const isOrdered = node.type.name === 'ordered_list';
  const items: { text: string; plain: number }[] = [];
  node.forEach((item, _offset, at) => {
    const bullet = other ? '* ' : '- ';
    const sign = isOrdered ? `${Number(node.attrs['start']) + at}${other ? ')' : '.'} ` : bullet;
    const checked: unknown = item.attrs['checked'];
    const box = typeof checked === 'boolean' ? (checked ? '[x] ' : '[ ] ') : '';
    const plain = childrenOf(item).filter(
      (child) => !isList(child) && !isEmpty(child, reader),
    ).length;
    const body = blocks(item, reader, plain > 1 ? '\n\n' : '\n');
    // No space stays behind the sign of an item with nothing in it
    const text = indented(box + body, sign, ' '.repeat(sign.length)).replace(/\s+$/u, '');
    items.push({ text, plain });
  });
  // With an empty line between the items when one of them has several paragraphs
  const isLoose = items.some(({ plain }) => plain > 1);
  return items.map(({ text }) => text).join(isLoose ? '\n\n' : '\n');
}

function blocks(parent: Node, reader: Reader, between = '\n\n'): string {
  const out: string[] = [];
  let before: Node | undefined;
  let flipped = false;
  parent.forEach((node) => {
    let text: string | undefined;
    switch (node.type.name) {
      case 'paragraph': {
        text = line(node, false, reader);
        // Markdown has no empty paragraph. An item may begin with one, when only lists follow in it
        if (
          text === '' &&
          !(parent.type.name === 'list_item' && before === undefined && onlyLists(parent, reader))
        ) {
          text = undefined;
        }
        break;
      }
      case 'heading': {
        text = heading(node, reader);
        break;
      }
      case 'blockquote': {
        text = blocks(node, reader)
          .split('\n')
          .map((each) => (each === '' ? '>' : `> ${each}`))
          .join('\n');
        break;
      }
      case 'code_block': {
        text = fenced(node);
        break;
      }
      case 'source': {
        text = node.textContent === '' ? undefined : node.textContent;
        break;
      }
      case 'horizontal_rule': {
        text = '---';
        break;
      }
      case 'bullet_list':
      case 'ordered_list': {
        // Two lists of a kind in a row are one list in Markdown, unless the sign changes
        flipped = before?.type === node.type ? !flipped : false;
        text = list(node, flipped, reader);
        break;
      }
      default: {
        break;
      }
    }
    if (text === undefined) return;
    // A numbered list that begins at another number than 1 cannot follow a line directly
    const apart =
      node.type.name === 'ordered_list' && Number(node.attrs['start']) !== 1 ? '\n\n' : between;
    out.push(before === undefined ? text : apart + text);
    before = node;
  });
  return out.join('');
}

/**
 * The Markdown for this document. `reader` is what reads Markdown back (`read`): every line is read
 * again, and one that would not come back as it was meant is written with less emphasis.
 */
export function write(doc: Node, reader: Reader): string {
  return blocks(doc, reader);
}
