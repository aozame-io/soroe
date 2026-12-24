/** The mail as plain text, for programs and people that show no HTML. */
import type { Block, Brand, EmailContent } from './content';
import { safeUrl } from './safe';

function blockText(block: Block, brand: Brand): string {
  if (block.kind === 'text' || block.kind === 'note') return block.text;
  if (block.kind === 'code') return `${block.label}: ${block.code}`;
  if (block.kind === 'facts')
    return block.rows.map(([label, value]) => `${label}: ${value}`).join('\n');
  // The address on a line of its own: a mail program makes it a link, and nothing sticks to it
  return `${block.label}:\n${safeUrl(block.url, brand.hosts)}`;
}

export function emailText(content: EmailContent, brand: Brand): string {
  const foot = [
    content.why,
    `${content.help}\n${safeUrl(brand.helpUrl, brand.hosts)}`,
    [brand.name, brand.address].filter(Boolean).join(', '),
  ];
  return [
    content.heading,
    ...content.blocks.map((block) => blockText(block, brand)),
    // "-- " and a line end is how a mail marks the start of its foot
    `-- \n${foot.join('\n')}`,
  ].join('\n\n');
}
