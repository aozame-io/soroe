/** The keys of a code field. `|` is the caret in the drawn texts, and `«…»` a selection. */
import { describe, expect, test } from 'bun:test';

import { editFor } from '../../src/ui/common/codeKeys';

/** Presses a key in a text drawn with its caret (`|`) or selection (`«…»`), and draws the outcome. */
function press(key: string, drawn: string, shift = false): string | undefined {
  const caret = drawn.indexOf('|');
  const start = caret === -1 ? drawn.indexOf('«') : caret;
  const end = caret === -1 ? drawn.indexOf('»') - 1 : caret;
  const text = drawn.replaceAll(/[|«»]/gu, '');
  const edit = editFor(key, shift, { text, start, end });
  if (edit === undefined) return undefined;
  const next = text.slice(0, edit.from) + edit.text + text.slice(edit.to);
  return edit.start === edit.end
    ? `${next.slice(0, edit.start)}|${next.slice(edit.start)}`
    : `${next.slice(0, edit.start)}«${next.slice(edit.start, edit.end)}»${next.slice(edit.end)}`;
}

describe('Tab', () => {
  test('puts in two spaces, also in place of a selection in one line', () => {
    expect(press('Tab', 'a|b')).toBe('a  |b');
    expect(press('Tab', 'a«bc»d')).toBe('a  |d');
  });
  test('indents every line that is selected, but no empty one', () => {
    expect(press('Tab', 'a\nb«c\n\nd»e')).toBe('a\n  b«c\n\n  d»e');
    expect(press('Tab', '«a\n»b')).toBe('  «a\n»b');
  });
  test('with Shift takes up to two spaces, or a tab, off each line', () => {
    expect(press('Tab', '    a|', true)).toBe('  a|');
    expect(press('Tab', ' a|', true)).toBe('a|');
    expect(press('Tab', '|a', true)).toBe('|a');
    expect(press('Tab', '  «a\n\tb\nc»', true)).toBe('«a\nb\nc»');
    expect(press('Tab', '  a\n |  b', true)).toBe('  a\n| b');
  });
});

describe('Enter', () => {
  test('keeps the indentation of the line', () => {
    expect(press('Enter', '  a;|')).toBe('  a;\n  |');
    expect(press('Enter', 'a«b»c')).toBe('a\n|c');
  });
  test('goes one step in after an opening bracket, and puts the closing one below', () => {
    expect(press('Enter', '(e) => {|}')).toBe('(e) => {\n  |\n}');
    expect(press('Enter', '  f(|')).toBe('  f(\n    |');
    expect(press('Enter', '{|)')).toBe('{\n  |)');
  });
});

describe('a closing bracket', () => {
  test('goes back one step on a line of its own', () => {
    expect(press('}', '{\n  |')).toBe('{\n}|');
    expect(press(')', 'f(\n    |')).toBe('f(\n  )|');
  });
  test('is typed as always elsewhere', () => {
    expect(press('}', '  a|')).toBeUndefined();
    expect(press(']', '|')).toBeUndefined();
    expect(press('x', '  |')).toBeUndefined();
  });
});
