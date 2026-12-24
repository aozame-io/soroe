/** Writes what was read of a Word file as lines of text, to compare. */
import { sampleDocx, type SampleDocument } from '../../ui-catalog/stories/office/samples';
import { openDocument } from '../src/document';
import type { Block, Inline } from '../src/wordModel';

/** The text of what is drawn, with a sign for what is no text. */
const plain = (inlines: readonly Inline[]): string =>
  inlines
    .map((inline) => {
      if (inline.type === 'text') return inline.text;
      if (inline.type === 'link')
        return `[${plain(inline.children)}](${inline.href ?? `#${inline.to}`})`;
      if (inline.type === 'ruby') return `${plain(inline.base)}(${inline.over})`;
      if (inline.type === 'note') return `^${inline.note}`;
      return `<${inline.type}${'alt' in inline ? ` ${inline.alt}` : ''}>`;
    })
    .join('');

export const line = (block: Block): string => {
  if (block.type === 'paragraph')
    return `${block.heading === undefined ? '' : `h${block.heading} `}${block.list === undefined ? '' : `li${block.list} `}${block.mark === undefined ? '' : `${block.mark} `}${plain(block.children)}`;
  if (block.type === 'box') return `box(${block.blocks.map(line).join('/')})`;
  if (block.type === 'table')
    return block.rows
      .map(({ cells }) =>
        cells
          .map((cell) => `${cell.columns}x${cell.rows}:${cell.blocks.map(line).join('/')}`)
          .join(' | '),
      )
      .join(' || ');
  return '---';
};
export async function lines(document: SampleDocument): Promise<string[]> {
  const { blocks } = await openDocument(sampleDocx(document));
  return blocks.map(line);
}

/** A paragraph, and a run of text, with their properties. */
export const p = (inner: string, about = ''): string =>
  `<w:p><w:pPr>${about}</w:pPr>${inner}</w:p>`;
export const r = (text: string, about = ''): string =>
  `<w:r><w:rPr>${about}</w:rPr><w:t>${text}</w:t></w:r>`;
