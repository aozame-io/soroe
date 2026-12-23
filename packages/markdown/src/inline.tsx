/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/* oxlint-disable react/no-array-index-key -- what marked reads has no name but its place in the text */
import type { Token, Tokens } from 'marked';

import type { ReactNode } from '#jsx';

import { decoded } from './entities';
import { inner, is, plain, wordsOf, type Options } from './tokens';
import { safeUrl } from './url';

import s from './markdown.module.css';

/** HTML in the text is never run. A comment says nothing, `<br>` breaks the line; the rest is shown as written. */
export function written(html: string, key: number): ReactNode {
  if (/^<!--[\s\S]*-->\s*$/u.test(html)) return null;
  if (/^<br\s*\/?>$/iu.test(html)) return <br key={key} />;
  return html;
}

const titleOf = (title: string | null | undefined): string | undefined =>
  title === null || title === undefined ? undefined : decoded(title);

/** A new tab knows nothing of the page it was opened from. */
const tab = ({ newTab }: Options): { target?: string; rel?: string } =>
  newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};

function link(token: Tokens.Link, options: Options, key: number): ReactNode {
  const children = inline(token.tokens, options);
  const href = safeUrl(decoded(token.href), 'link');
  // A link to something that could run is only its words
  if (href === undefined) return children;
  return (
    <a key={key} className={s['link']} href={href} title={titleOf(token.title)} {...tab(options)}>
      {children}
    </a>
  );
}

function picture(token: Tokens.Image, options: Options, key: number): ReactNode {
  const alt = plain(token.tokens) || decoded(token.text);
  const address = decoded(token.href);
  if (!options.images) {
    const href = safeUrl(address, 'link');
    if (href === undefined || alt === '') return alt;
    return (
      <a key={key} className={s['link']} href={href} title={titleOf(token.title)} {...tab(options)}>
        {alt}
      </a>
    );
  }
  const src = safeUrl(address, 'picture');
  if (src === undefined) return alt;
  return (
    <img
      key={key}
      className={s['image']}
      src={src}
      alt={alt}
      title={titleOf(token.title)}
      loading="lazy"
    />
  );
}

/** The box of a task: it shows what is done, and cannot be pressed. */
export const box = (checked: boolean, key: number): ReactNode => (
  // oxlint-disable-next-line react/checked-requires-onchange-or-readonly -- `disabled` に変えるものは無い。hono/jsx は readOnly を `readOnly="true"` と書く
  <input key={key} className={s['check']} type="checkbox" checked={checked} disabled />
);

/** The marks inside a line: emphasis, code, links, pictures. */
export function inline(tokens: readonly Token[] | undefined, options: Options): ReactNode[] {
  return (tokens ?? []).map((token, key): ReactNode => {
    if (is(token, 'strong')) return <strong key={key}>{inline(token.tokens, options)}</strong>;
    if (is(token, 'em')) return <em key={key}>{inline(token.tokens, options)}</em>;
    if (is(token, 'del')) return <del key={key}>{inline(token.tokens, options)}</del>;
    if (is(token, 'codespan'))
      return (
        <code key={key} className={s['code']} dir="ltr">
          {token.text}
        </code>
      );
    if (is(token, 'br')) return <br key={key} />;
    if (is(token, 'link')) return link(token, options, key);
    if (is(token, 'image')) return picture(token, options, key);
    if (is(token, 'checkbox')) return box(token.checked, key);
    if (is(token, 'html')) return written(token.text, key);
    if (is(token, 'escape')) return token.text;
    const within = inner(token);
    if (within !== undefined) return inline(within, options);
    return 'text' in token && typeof token.text === 'string' ? wordsOf(token.text) : null;
  });
}

/** A line that starts with the box of a task: the words beside it are its name. */
export function line(tokens: readonly Token[] | undefined, options: Options): ReactNode {
  const drawn = inline(tokens, options);
  return is(tokens?.[0], 'checkbox') ? <label>{drawn}</label> : drawn;
}
