/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import type { ComponentChildren } from '#preact';

/** `**bold**`, `_italic_` and `` `code` `` of a text; the rest is shown as it is. */
export function InlineMarkdown({ text }: { text: string }) {
  const out: ComponentChildren[] = [];
  const re = /\*\*(?<b>[^*]+)\*\*|_(?<i>[^_]+)_|`(?<c>[^`]+)`/gu;
  let last = 0;
  [...text.matchAll(re)].forEach((m) => {
    out.push(text.slice(last, m.index));
    const { b, i, c } = m.groups ?? {};
    if (b !== undefined) out.push(<strong key={m.index}>{b}</strong>);
    else if (i === undefined) out.push(<code key={m.index}>{c}</code>);
    else out.push(<em key={m.index}>{i}</em>);
    last = m.index + m[0].length;
  });
  out.push(text.slice(last));
  return out;
}
