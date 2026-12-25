/** What the buttons and keys of the rich text editor do to a document, told in the Markdown before and after. */
import { describe, expect, test } from 'bun:test';

import { EditorState, TextSelection, type Command } from '../src/pm';
import {
  check,
  code,
  heading,
  link,
  linkAt,
  list,
  listKind,
  mark,
  pressed,
  quote,
  unlink,
} from '../src/richCommands';
import { read } from '../src/richRead';
import { write } from '../src/richWrite';

/**
 * A document with the selection where the text has `‹` and `›` (a caret where it has `¦`). The
 * signs are looked for in the words of the document, not in its Markdown.
 */
function stateOf(markdown: string): EditorState {
  const doc = read(markdown);
  let state = EditorState.create({ doc });
  const find = (sign: string): number | undefined => {
    let at: number | undefined;
    state.doc.descendants((node, pos) => {
      const index = node.isText ? (node.text ?? '').indexOf(sign) : -1;
      if (index !== -1) at = pos + index;
    });
    return at;
  };
  const cut = (sign: string): number | undefined => {
    const at = find(sign);
    if (at !== undefined) state = state.apply(state.tr.delete(at, at + 1));
    return at;
  };
  const caret = cut('¦');
  if (caret !== undefined)
    return state.apply(state.tr.setSelection(TextSelection.create(state.doc, caret)));
  const to = cut('›');
  const from = cut('‹');
  if (from === undefined || to === undefined) throw new Error('no selection in the text');
  return state.apply(state.tr.setSelection(TextSelection.create(state.doc, from, to - 1)));
}

/** The Markdown after the command; `undefined` when the command does not apply. */
function after(markdown: string, command: Command): string | undefined {
  let state = stateOf(markdown);
  const applies = command(state, (tr) => {
    state = state.apply(tr);
  });
  return applies ? write(state.doc, read) : undefined;
}

describe('the marks', () => {
  test('go around the selection, and come off when the button is pressed again', () => {
    expect(after('a ‹b› c', mark('strong'))).toBe('a **b** c');
    expect(after('a **‹b›** c', mark('strong'))).toBe('a b c');
    expect(after('日本語の‹強調›です', mark('em'))).toBe('日本語の*強調*です');
    expect(after('a ‹b› c', mark('strike'))).toBe('a ~~b~~ c');
  });

  test('are shown as pressed where the caret is in them, and where they are switched on for what is typed next', () => {
    expect(pressed(stateOf('a **b¦c** d')).strong).toBe(true);
    expect(pressed(stateOf('a **bc** d¦')).strong).toBe(false);
    expect(pressed(stateOf('a ‹b **c** d› e')).strong).toBe(true);
    let state = stateOf('a¦');
    mark('em')(state, (tr) => {
      state = state.apply(tr);
    });
    expect(pressed(state).em).toBe(true);
    expect(pressed(state).strong).toBe(false);
  });
});

describe('the code button', () => {
  test('marks a selection in one line as code', () => {
    expect(after('run ‹npm test› now', code)).toBe('run `npm test` now');
    expect(after('run `‹npm test›` now', code)).toBe('run npm test now');
  });

  test('makes the block code where nothing is selected, or more than a line, and a paragraph again', () => {
    expect(after('const a = 1;¦', code)).toBe('```\nconst a = 1;\n```');
    expect(after('```\nconst a = 1;¦\n```', code)).toBe('const a = 1;');
    expect(pressed(stateOf('```\nconst a = 1;¦\n```')).codeBlock).toBe(true);
  });
});

describe('the heading and the quote', () => {
  test('a line becomes a heading of the second level, and a paragraph again', () => {
    expect(after('Title¦', heading)).toBe('## Title');
    expect(after('## Title¦', heading)).toBe('Title');
    expect(after('# Title¦', heading)).toBe('Title');
    expect(pressed(stateOf('### Title¦')).heading).toBe(true);
  });

  test('a block goes into a quote, and out of the quote it is in', () => {
    expect(after('said¦', quote)).toBe('> said');
    expect(after('> said¦', quote)).toBe('said');
    expect(after('> one\n>\n> two¦', quote)).toBe('> one\n\ntwo');
    expect(pressed(stateOf('> - item¦')).quote).toBe(true);
    expect(pressed(stateOf('said¦')).quote).toBe(false);
  });
});

describe('the lists', () => {
  test('a line becomes an item of the kind of the button', () => {
    expect(after('milk¦', list('bullet'))).toBe('- milk');
    expect(after('milk¦', list('ordered'))).toBe('1. milk');
    expect(after('milk¦', list('task'))).toBe('- [ ] milk');
  });

  test('the button of the kind the caret is in takes the item out of the list', () => {
    expect(after('- milk¦', list('bullet'))).toBe('milk');
    expect(after('1. milk¦', list('ordered'))).toBe('milk');
    expect(after('- [x] milk¦', list('task'))).toBe('milk');
    expect(after('- milk\n- eggs¦\n- tea', list('bullet'))).toBe('- milk\n\neggs\n\n- tea');
  });

  test('the button of another kind changes the whole list, and keeps what was done', () => {
    expect(after('- milk¦\n- eggs', list('ordered'))).toBe('1. milk\n2. eggs');
    expect(after('3. milk¦\n4. eggs', list('bullet'))).toBe('- milk\n- eggs');
    expect(after('- milk¦\n- eggs', list('task'))).toBe('- [ ] milk\n- [ ] eggs');
    expect(after('- [x] milk¦\n- [ ] eggs', list('bullet'))).toBe('- milk\n- eggs');
    expect(after('- [x] milk¦\n- [ ] eggs', list('ordered'))).toBe('1. milk\n2. eggs');
  });

  test('the kind is that of the nearest list', () => {
    expect(listKind(stateOf('- a\n  1. b¦'))).toBe('ordered');
    expect(listKind(stateOf('1. a\n   - [ ] b¦'))).toBe('task');
    expect(listKind(stateOf('- a¦'))).toBe('bullet');
    expect(listKind(stateOf('a¦'))).toBeUndefined();
    expect(pressed(stateOf('- [ ] a¦'))).toMatchObject({
      task: true,
      bullet: false,
      ordered: false,
    });
  });

  test('a task is checked and unchecked; outside a task nothing happens', () => {
    expect(after('- [ ] milk¦', check)).toBe('- [x] milk');
    expect(after('- [x] milk¦', check)).toBe('- [ ] milk');
    expect(after('- milk¦', check)).toBeUndefined();
    expect(after('milk¦', check)).toBeUndefined();
  });
});

describe('a link', () => {
  test('goes on the selection', () => {
    expect(after('see ‹the guide› first', link('https://example.com/a'))).toBe(
      'see [the guide](https://example.com/a) first',
    );
  });

  test('is written as its own words where nothing is selected', () => {
    expect(after('see ¦', link('https://example.com'))).toBe(
      'see [https://example.com](https://example.com)',
    );
  });

  test('at the caret is found whole, gets the new address, and comes off whole', () => {
    const state = stateOf('see [the **gui¦de**](https://example.com/a) first');
    expect(linkAt(state)).toMatchObject({ href: 'https://example.com/a' });
    expect(pressed(state).link).toBe(true);
    expect(after('see [the **gui¦de**](https://example.com/a) first', link('/b'))).toBe(
      'see [the **guide**](/b) first',
    );
    expect(after('see [the **gui¦de**](https://example.com/a) first', unlink)).toBe(
      'see the **guide** first',
    );
  });

  test('of two that touch, only the one at the caret', () => {
    expect(after('[on¦e](/a)[two](/b)', unlink)).toBe('one[two](/b)');
  });

  test('in a selection is found, and comes off the selection', () => {
    expect(linkAt(stateOf('a ‹b [c](/x) d› e'))).toMatchObject({ href: '/x' });
    expect(after('a ‹b [c](/x) d› e', unlink)).toBe('a b c d e');
  });

  test('is not found where there is none', () => {
    expect(linkAt(stateOf('plain¦ words'))).toBeUndefined();
    expect(linkAt(stateOf('‹plain› words'))).toBeUndefined();
    expect(after('plain¦ words', unlink)).toBeUndefined();
  });
});

test('a paragraph longer than a call takes arguments is written as it is', () => {
  const words = 'word '.repeat(200_000).trimEnd();
  expect(write(read(words), read).trimEnd() === words).toBe(true);
});
