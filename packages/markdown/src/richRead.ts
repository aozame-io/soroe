/** From Markdown to the document of the rich text editor. */
import { Lexer, type Token, type Tokens } from 'marked';

import { decoded } from './entities';
import type { Mark, Node } from './pm';
import { schema } from './richSchema';
import { is, wordsOf } from './tokens';

const { nodes, marks } = schema;

/** A line end in a paragraph is a space; between two characters of Japanese or Chinese it is nothing, as in the viewer. */
const words = (text: string): string => wordsOf(text).replaceAll('\n', ' ');

const letters = (value: string, set: readonly Mark[]): Node[] =>
  value === '' ? [] : [schema.text(value, set)];

function inline(tokens: readonly Token[] | undefined, set: readonly Mark[]): Node[] {
  return (tokens ?? []).flatMap((token): Node[] => {
    if (is(token, 'text'))
      return token.tokens === undefined
        ? letters(words(token.text), set)
        : inline(token.tokens, set);
    if (is(token, 'escape')) return letters(token.text, set);
    if (is(token, 'strong')) return inline(token.tokens, marks.strong.create().addToSet(set));
    if (is(token, 'em')) return inline(token.tokens, marks.em.create().addToSet(set));
    if (is(token, 'del')) return inline(token.tokens, marks.strike.create().addToSet(set));
    // Code is as it was written: `&amp;` in it is five letters
    if (is(token, 'codespan')) return letters(token.text, marks.code.create().addToSet(set));
    if (is(token, 'br')) return [nodes.hard_break.create()];
    if (is(token, 'link')) {
      const made = marks.link.create({
        href: decoded(token.href),
        title: decoded(token.title ?? ''),
      });
      return inline(token.tokens, made.addToSet(set));
    }
    if (is(token, 'checkbox')) return [];
    // A picture, HTML: kept as its source
    return token.raw === '' ? [] : [nodes.inline_source.create({ text: token.raw })];
  });
}

function source(raw: string): Node[] {
  const kept = raw.replace(/\n+$/u, '');
  return kept === '' ? [] : [nodes.source.create(null, schema.text(kept))];
}

function item(token: Tokens.ListItem): Node {
  const content = blocks(token.tokens.filter((each) => !is(each, 'checkbox')));
  // An item begins with a paragraph, also one that has only a list in it
  const first = content[0]?.type === nodes.paragraph ? [] : [nodes.paragraph.create()];
  return nodes.list_item.create({ checked: token.task ? token.checked === true : null }, [
    ...first,
    ...content,
  ]);
}

function block(token: Token): Node[] {
  if (is(token, 'space')) return [];
  // `text` is the words of a list item without empty lines around it
  if (is(token, 'paragraph') || is(token, 'text'))
    return [nodes.paragraph.create(null, inline(token.tokens, []))];
  if (is(token, 'heading'))
    return [nodes.heading.create({ level: token.depth }, inline(token.tokens, []))];
  if (is(token, 'blockquote')) {
    const content = blocks(token.tokens);
    return [
      nodes.blockquote.create(null, content.length === 0 ? [nodes.paragraph.create()] : content),
    ];
  }
  if (is(token, 'code')) {
    // marked counts one line end too many where code ends with empty lines, or is followed by a line
    const code = token.text.replace(/\n(?=\n*$)/u, '');
    return [
      nodes.code_block.create({ language: token.lang ?? '' }, code === '' ? [] : schema.text(code)),
    ];
  }
  if (is(token, 'hr')) return [nodes.horizontal_rule.create()];
  if (is(token, 'list') && token.items.length > 0) {
    const items = token.items.map(item);
    return token.ordered
      ? [
          nodes.ordered_list.create(
            { start: typeof token.start === 'number' ? token.start : 1 },
            items,
          ),
        ]
      : [nodes.bullet_list.create(null, items)];
  }
  // A table, HTML, the address of a link written apart: kept as its source
  return source(token.raw);
}

function blocks(tokens: readonly Token[]): Node[] {
  return tokens.flatMap((token): Node[] => {
    try {
      const made = block(token);
      made.forEach((each) => {
        each.check();
      });
      return made;
    } catch {
      // What the document cannot hold in this shape stays as its source
      return source(token.raw);
    }
  });
}

/**
 * The document for this Markdown. What the editor does not write by itself (a table, HTML, a
 * picture) is kept as its source, so nothing is lost when the document is written again.
 */
export function read(markdown: string): Node {
  let content: Node[];
  try {
    content = blocks(new Lexer({ gfm: true }).lex(markdown));
  } catch {
    // A text nested too deep to read
    content = source(markdown);
  }
  return nodes.doc.create(null, content.length === 0 ? [nodes.paragraph.create()] : content);
}
