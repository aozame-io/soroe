/** What the buttons and keys of the editor do to a text. `[` and `]` in the samples stand for the selection. */
import { describe, expect, test } from 'bun:test';

import {
  coded,
  continued,
  editedText,
  led,
  linked,
  marked,
  type Edit,
  type Typed,
} from '../src/edits';

/** `a [b] c` → the text `a b c` with `b` selected. `|` is a caret. */
function typed(sample: string): Typed {
  const caret = sample.indexOf('|');
  if (caret !== -1) return { text: sample.replace('|', ''), start: caret, end: caret };
  const start = sample.indexOf('[[');
  const end = sample.indexOf(']]') - 2;
  return { text: sample.replace('[[', '').replace(']]', ''), start, end };
}

/** The text after the edit, with the selection written the same way. */
function shown(sample: string, change: (typed: Typed) => Edit | undefined): string | undefined {
  const before = typed(sample);
  const edit = change(before);
  if (edit === undefined) return undefined;
  const text = editedText(before.text, edit);
  if (edit.start === edit.end) return `${text.slice(0, edit.start)}|${text.slice(edit.start)}`;
  return `${text.slice(0, edit.start)}[[${text.slice(edit.start, edit.end)}]]${text.slice(edit.end)}`;
}

describe('marks around words', () => {
  const bold = (sample: string): string | undefined => shown(sample, (t) => marked(t, '**'));
  const italic = (sample: string): string | undefined => shown(sample, (t) => marked(t, '*'));

  test('go around the selection and away again', () => {
    expect(bold('a [[b]] c')).toBe('a **[[b]]** c');
    expect(bold('a **[[b]]** c')).toBe('a [[b]] c');
    expect(shown('a [[b]] c', (t) => marked(t, '~~'))).toBe('a ~~[[b]]~~ c');
    expect(shown('a [[b]] c', (t) => marked(t, '`'))).toBe('a `[[b]]` c');
  });

  test('leave the spaces at the ends of the selection outside: `** b **` is not bold', () => {
    expect(bold('a[[ b ]]c')).toBe('a **[[b]]** c');
    expect(bold('日本語の[[強調]]です')).toBe('日本語の**[[強調]]**です');
  });

  test('with nothing selected, the pair is written around the caret, and taken away from around it', () => {
    expect(bold('a |')).toBe('a **|**');
    expect(bold('a **|**')).toBe('a |');
    expect(bold('a[[  ]]b')).toBe('a  **|**b');
  });

  test('go away when they are inside the selection', () => {
    expect(bold('a [[**b**]] c')).toBe('a [[b]] c');
    expect(italic('[[*b*]]')).toBe('[[b]]');
  });

  test('bold and italic do not take each other for themselves', () => {
    expect(italic('**[[b]]**')).toBe('***[[b]]***');
    expect(italic('***[[b]]***')).toBe('**[[b]]**');
    expect(bold('***[[b]]***')).toBe('*[[b]]*');
    expect(bold('*[[b]]*')).toBe('***[[b]]***');
    expect(italic('[[**b**]]')).toBe('*[[**b**]]*');
  });
});

describe('signs before lines', () => {
  const list = (sample: string): string | undefined => shown(sample, (t) => led(t, 'bullet'));

  test('every line of the selection gets one, empty lines between them do not', () => {
    expect(list('[[a\n\nb]]\nc')).toBe('[[- a\n\n- b]]\nc');
    expect(shown('x\n[[a\nb\n]]c', (t) => led(t, 'ordered'))).toBe('x\n[[1. a\n2. b]]\nc');
    expect(shown('[[a\nb]]', (t) => led(t, 'task'))).toBe('[[- [ ] a\n- [ ] b]]');
    expect(shown('[[a\nb]]', (t) => led(t, 'quote'))).toBe('[[> a\n> b]]');
  });

  test('pressed again, they go', () => {
    expect(list('[[- a\n\n- b]]')).toBe('[[a\n\nb]]');
    expect(shown('[[1. a\n2) b]]', (t) => led(t, 'ordered'))).toBe('[[a\nb]]');
    expect(shown('[[> a\n>b]]', (t) => led(t, 'quote'))).toBe('[[a\nb]]');
    expect(shown('## a|', (t) => led(t, 'heading'))).toBe('a|');
  });

  test('a list changes its kind, and keeps how far it is indented', () => {
    expect(shown('[[- a\n  - [x] b]]', (t) => led(t, 'ordered'))).toBe('[[1. a\n  2. b]]');
    expect(shown('[[1. a\n- b]]', (t) => led(t, 'task'))).toBe('[[- [ ] a\n- [ ] b]]');
    // One line is an item and one is not: all become items
    expect(list('[[- a\nb]]')).toBe('[[- a\n- b]]');
  });

  test('the caret stays in its word', () => {
    expect(list('one\ntw|o')).toBe('one\n- tw|o');
    expect(list('- tw|o')).toBe('tw|o');
    expect(list('-| two')).toBe('|two');
    expect(list('|')).toBe('- |');
    expect(shown('# Ti|tle', (t) => led(t, 'heading'))).toBe('## Ti|tle');
    expect(shown('Ti|tle', (t) => led(t, 'heading'))).toBe('## Ti|tle');
  });

  test('a quote is put around a list and a heading as they are', () => {
    expect(shown('[[- a\n## b]]', (t) => led(t, 'quote'))).toBe('[[> - a\n> ## b]]');
  });
});

describe('links and code', () => {
  test('a link waits for its address, or for its words when an address was selected', () => {
    expect(shown('see [[the guide]] now', linked)).toBe('see [the guide]([[url]]) now');
    expect(shown('see [[https://a.example/b?c=1]]', linked)).toBe(
      'see [|](https://a.example/b?c=1)',
    );
    expect(shown('see |', linked)).toBe('see [|](url)');
  });

  test('a bracket alone in the words of a link does not end it', () => {
    expect(shown('[[a] b]]', linked)).toBe(String.raw`[a\] b]([[url]])`);
    expect(shown('[[a [b] c]]', linked)).toBe('[a [b] c]([[url]])');
    // In code a bracket is a letter, and a backslash would be one too
    expect(shown('[[`a]` b]]', linked)).toBe('[`a]` b]([[url]])');
  });

  test('code in a line is a mark, code over lines a block on lines of its own', () => {
    expect(shown('run [[bun test]]', coded)).toBe('run `[[bun test]]`');
    expect(shown('[[a\nb]]', coded)).toBe('```\n[[a\nb]]\n```');
    expect(shown('x [[a\nb\n]]y', coded)).toBe('x \n```\n[[a\nb\n]]```\ny');
    // A fence in the code does not end the block
    expect(shown('[[```\na\n```]]', coded)).toBe('````\n[[```\na\n```]]\n````');
  });
});

describe('Enter', () => {
  const enter = (sample: string): string | undefined => shown(sample, continued);

  test('goes on with the list: the same sign, the next number, an empty box', () => {
    expect(enter('- a|')).toBe('- a\n- |');
    expect(enter('  * a|')).toBe('  * a\n  * |');
    expect(enter('9. a|')).toBe('9. a\n10. |');
    expect(enter('1) a|')).toBe('1) a\n2) |');
    expect(enter('- [x] a|')).toBe('- [x] a\n- [ ] |');
    expect(enter('> a|')).toBe('> a\n> |');
    // In the middle of an item, the rest goes to the new one
    expect(enter('- a|b')).toBe('- a\n- |b');
  });

  test('on an item with nothing in it, ends the list', () => {
    expect(enter('- a\n- |')).toBe('- a\n|');
    expect(enter('- [ ] |')).toBe('|');
    expect(enter('> |')).toBe('|');
    expect(enter('2. |\nnext')).toBe('|\nnext');
    // Not when words follow the caret
    expect(enter('- |a')).toBe('- \n- |a');
  });

  test('is left to the browser everywhere else', () => {
    expect(enter('a|')).toBeUndefined();
    expect(enter('-a|')).toBeUndefined();
    expect(enter('|- a')).toBeUndefined();
    expect(enter('- [[a]]')).toBeUndefined();
    expect(enter('**a**|')).toBeUndefined();
  });
});
