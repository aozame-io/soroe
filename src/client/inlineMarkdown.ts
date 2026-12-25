/** `code`, **bold** and links of a one-line description, as DOM nodes (never as HTML text). */
import { h } from '#ui/dom';

const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/gu;
const LINK = /^\[(?<label>[^\]]+)\]\((?<href>[^)]+)\)$/u;

function inlineNode(tok: string): Node | string {
  if (tok.startsWith('`')) return h('code', {}, tok.slice(1, -1));
  if (tok.startsWith('**')) return h('strong', {}, tok.slice(2, -2));
  const groups = LINK.exec(tok)?.groups;
  const label = groups?.['label'];
  const href = groups?.['href'];
  if (label === undefined || href === undefined) return tok;
  return h('a', { href, target: '_blank', rel: 'noopener' }, label);
}

/** Appends `text` to `el`. */
export function inline(el: HTMLElement, text: string): HTMLElement {
  let last = 0;
  [...text.matchAll(INLINE)].forEach((m) => {
    el.append(text.slice(last, m.index), inlineNode(m[0]));
    last = m.index + m[0].length;
  });
  el.append(text.slice(last));
  return el;
}
