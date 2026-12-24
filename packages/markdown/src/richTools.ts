/** The buttons of the rich text editor, and how the address of a link is read. */
import type { DrawingName } from './drawings';
import type { Command } from './pm';
import { code, heading, list, mark, quote, type Pressed } from './richCommands';
import { safeUrl } from './url';

type ToolName = Exclude<DrawingName, 'preview'>;
export type RichTool = {
  name: ToolName;
  /** Left out for the link, which asks for its address first. */
  run?: Command;
  on: (now: Pressed) => boolean;
  key?: string;
  first?: boolean;
};

/** In the order of the row, the same as in `MarkdownEditor`. `key` is pressed with Ctrl, or ⌘ on a Mac. */
export const TOOLS: readonly RichTool[] = [
  { name: 'bold', key: 'b', run: mark('strong'), on: (now) => now.strong },
  { name: 'italic', key: 'i', run: mark('em'), on: (now) => now.em },
  { name: 'strikethrough', run: mark('strike'), on: (now) => now.strike },
  { name: 'heading', first: true, run: heading, on: (now) => now.heading },
  { name: 'quote', run: quote, on: (now) => now.quote },
  { name: 'code', key: 'e', run: code, on: (now) => now.code || now.codeBlock },
  { name: 'link', key: 'k', on: (now) => now.link },
  { name: 'bulletedList', first: true, run: list('bullet'), on: (now) => now.bullet },
  { name: 'numberedList', run: list('ordered'), on: (now) => now.ordered },
  { name: 'taskList', run: list('task'), on: (now) => now.task },
];

export const NONE: Pressed = {
  strong: false,
  em: false,
  strike: false,
  code: false,
  link: false,
  heading: false,
  quote: false,
  codeBlock: false,
  bullet: false,
  ordered: false,
  task: false,
};

const SITE = /^[\w-]+(?:\.[\w-]+)+(?::\d+)?(?:[/?#]|$)/u;
const OWN_MACHINE = /^localhost(?::\d+)?(?:[/?#]|$)/iu;

/**
 * The address as it is kept: `example.com` is a site, not a page of this one. `undefined` for one
 * that a link may not have, such as `javascript:`.
 */
export function addressOf(typed: string): string | undefined {
  const address = typed.trim();
  if (address === '') return undefined;
  if (OWN_MACHINE.test(address)) return `http://${address}`;
  return safeUrl(SITE.test(address) ? `https://${address}` : address, 'link');
}
