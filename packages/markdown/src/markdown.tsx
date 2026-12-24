/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/* oxlint-disable react/no-array-index-key -- what marked reads has no name but its place in the text */
import { Lexer, type Token, type Tokens } from 'marked';

import { useMemo, type ReactNode } from '#jsx';

import { cx } from './cx';
import { box, inline, line, written } from './inline';
import { is, plain, type Options } from './tokens';

import s from './markdown.module.css';

export type MarkdownProps = {
  /** The Markdown: CommonMark with the tables, task lists, ~~strikethrough~~ and bare links of GitHub. */
  text: string;
  /** The level a `#` gets in a page that has its own `<h1>`: with `2`, `#` is an `<h2>`. None goes past `<h6>`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Every line end in a paragraph is a line break, as in a comment on GitHub or a chat. */
  breaks?: boolean;
  /** `false` loads no pictures: each is a link with its description. For a text from a stranger, who would learn who opened it. */
  images?: boolean;
  /** Links open in a new tab. */
  newTab?: boolean;
  /** Draws a block of code, such as with the `CodeViewer` of `@soroe/code`. Left out, or when it returns nothing, the block has one color. Keep it outside of your component, so that the text is not drawn anew each time. */
  code?: ((text: string, language: string | undefined) => ReactNode) | undefined;
};

const HEADINGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;
const ALIGNED = { left: s['is-left'], center: s['is-center'], right: s['is-right'] };

function item(token: Tokens.ListItem, options: Options, key: number): ReactNode {
  const [first, second, ...rest] = token.tokens;
  return (
    <li key={key} className={cx(token.task && s['is-task'])}>
      {/* In a list without empty lines the box and the words are two tokens; with them, both are in a paragraph */}
      {is(first, 'checkbox') && is(second, 'text') ? (
        <>
          <label>
            {box(first.checked, 0)}
            {inline(second.tokens, options)}
          </label>
          {blocks(rest, options)}
        </>
      ) : (
        blocks(token.tokens, options)
      )}
    </li>
  );
}

function table(token: Tokens.Table, options: Options, key: number): ReactNode {
  const cell = ({ tokens, align }: Tokens.TableCell, at: number, head: boolean): ReactNode => {
    const className = cx(align !== null && ALIGNED[align]);
    return head ? (
      <th key={at} className={className} scope="col">
        {inline(tokens, options)}
      </th>
    ) : (
      <td key={at} className={className}>
        {inline(tokens, options)}
      </td>
    );
  };
  const names = token.header.map(({ tokens }) => plain(tokens).trim()).filter(Boolean);
  return (
    // A wide table scrolls in its place, also with the keyboard; its columns are its name
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 横に長い表を、キーボードでも動かせるように
    <div key={key} className={s['scroll']} role="group" aria-label={names.join(', ')} tabIndex={0}>
      <table className={s['table']}>
        <thead>
          <tr>{token.header.map((each, at) => cell(each, at, true))}</tr>
        </thead>
        <tbody>
          {token.rows.map((row, at) => (
            <tr key={at}>{row.map((each, column) => cell(each, column, false))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function code({ lang, text }: Tokens.Code, options: Options, key: number): ReactNode {
  const word = lang?.trim().split(/\s+/u)[0];
  const language = word === '' ? undefined : word;
  const own = options.code?.(text, language);
  if (own !== undefined && own !== null && own !== false) return <div key={key}>{own}</div>;
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 横に長いコードを、キーボードでスクロールできるように
    <pre key={key} className={s['block']} tabIndex={0}>
      {/* The class is what highlighters look for */}
      <code dir="ltr" className={cx(language !== undefined && `language-${language}`)}>
        {text}
      </code>
    </pre>
  );
}

function list({ ordered, start, items }: Tokens.List, options: Options, key: number): ReactNode {
  const drawn = items.map((each, at) => item(each, options, at));
  return ordered ? (
    <ol key={key} className={s['list']} start={start === '' || start === 1 ? undefined : start}>
      {drawn}
    </ol>
  ) : (
    <ul key={key} className={s['list']}>
      {drawn}
    </ul>
  );
}

function heading({ depth, tokens }: Tokens.Heading, options: Options, key: number): ReactNode {
  const Tag = HEADINGS[Math.min(6, depth + options.headingLevel - 1) - 1] ?? 'h6';
  return (
    // The size is that of what was written, whatever the level in the page
    <Tag key={key} className={cx(s['heading'], s[`is-${Math.min(depth, 4)}`])}>
      {inline(tokens, options)}
    </Tag>
  );
}

/** Paragraphs, headings, lists and the other things that stand on their own lines. */
function blocks(tokens: readonly Token[], options: Options): ReactNode[] {
  return tokens.map((token, key): ReactNode => {
    if (is(token, 'space') || is(token, 'def')) return null;
    if (is(token, 'hr')) return <hr key={key} className={s['rule']} />;
    if (is(token, 'heading')) return heading(token, options, key);
    if (is(token, 'code')) return code(token, options, key);
    if (is(token, 'blockquote'))
      return (
        <blockquote key={key} className={s['quote']}>
          {blocks(token.tokens, options)}
        </blockquote>
      );
    if (is(token, 'list')) return list(token, options, key);
    if (is(token, 'table')) return table(token, options, key);
    if (is(token, 'html')) {
      const shown = written(token.text.trim(), 0);
      return shown === null ? null : (
        <p key={key} className={s['written']}>
          {shown}
        </p>
      );
    }
    if (is(token, 'paragraph')) return <p key={key}>{line(token.tokens, options)}</p>;
    // The words of a list item without empty lines around it
    return inline([token], options);
  });
}

/**
 * A text written in Markdown, drawn in the look of Soroe UI. It is safe for a text from anybody:
 * HTML in it is shown as it was written and never run, and a link or a picture goes only to the web,
 * to a mail address, a phone number or a path of this site.
 */
export function Markdown({
  text,
  headingLevel = 1,
  breaks = false,
  images = true,
  newTab = false,
  code: drawCode,
}: MarkdownProps) {
  const drawn = useMemo((): ReactNode => {
    try {
      return blocks(new Lexer({ gfm: true, breaks }).lex(text), {
        headingLevel,
        images,
        newTab,
        code: drawCode,
      });
    } catch {
      // A text nested too deep to read: it is shown as it was written
      return <p className={s['written']}>{text}</p>;
    }
  }, [text, headingLevel, breaks, images, newTab, drawCode]);
  return <div className={s['markdown']}>{drawn}</div>;
}
