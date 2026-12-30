/** The field for code: its two layers, its keys, and what assistive technology is told. */
import { beforeAll, expect, test } from 'bun:test';

import { codeField, type CodeFieldOptions } from '../../src/ui/common/codeField';
import { tokenize } from '../../src/ui/common/highlight';
import { setupDom } from '../support/dom';

setupDom('');

// happy-dom has none. A browser that refuses it is the other way the field has to work; undo is in the E2E
beforeAll(() => {
  Object.defineProperty(document, 'execCommand', { value: () => false, configurable: true });
});

function make(over: Partial<CodeFieldOptions> = {}) {
  const typed: string[] = [];
  const field = codeField({
    id: 'code',
    name: 'onClick',
    value: '(e) => {}',
    language: 'js',
    onInput: (value) => {
      typed.push(value);
    },
    ...over,
  });
  document.body.replaceChildren(field.element);
  const press = (key: string, init: KeyboardEventInit = {}): boolean =>
    field.area.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true, ...init }));
  const colored = () => field.element.querySelector('.soroe-colors')?.textContent;
  return { ...field, typed, press, colored };
}

test('what is typed is colored and handed on', () => {
  const { area, typed, colored, element } = make();
  expect(area.getAttribute('aria-label')).toBe('onClick');
  area.value = 'return 1';
  area.dispatchEvent(new Event('input'));
  expect(typed).toEqual(['return 1']);
  expect(colored()).toBe('return 1\n');
  expect(element.querySelector('.soroe-colors span')?.textContent).toBe('return');
});

test('Tab writes two spaces, and leaves the field after Escape', () => {
  const { area, press, typed } = make();
  area.setSelectionRange(0, 0);
  expect(press('Tab')).toBeFalse();
  expect(area.value).toBe('  (e) => {}');
  expect(typed).toEqual(['  (e) => {}']);
  press('Escape');
  press('Shift');
  expect(press('Tab')).toBeTrue();
  // Coming back later is not leaving
  press('Escape');
  area.dispatchEvent(new FocusEvent('blur'));
  expect(press('Tab')).toBeFalse();
});

test('keys of an input method and shortcuts are left alone', () => {
  const { area, press } = make();
  expect(press('Enter', { isComposing: true })).toBeTrue();
  expect(press('Enter', { ctrlKey: true })).toBeTrue();
  expect(press('Tab', { altKey: true })).toBeTrue();
  expect(area.value).toBe('(e) => {}');
});

test('line numbers follow the code', () => {
  const { element, setValue } = make({ lineNumbers: true, value: 'a\nb' });
  const numbers = () => element.querySelector('span[aria-hidden]')?.textContent;
  expect(numbers()).toBe('1\n2');
  setValue('a\nb\n');
  expect(numbers()).toBe('1\n2\n3');
});

test('other code is put in like typing, and an error is told', () => {
  const { area, setValue, setError, typed, element } = make({ error: 'Broken' });
  expect(area.ariaInvalid).toBe('true');
  expect(element.querySelector('[role=alert]')?.textContent).toBe('Broken');
  setValue('() => {}');
  setValue('() => {}');
  expect(typed).toEqual(['() => {}']);
  setError(undefined);
  expect(area.ariaInvalid).toBe('false');
  expect(element.querySelector('[role=alert]')?.textContent).toBe('');
});

test('JavaScript has no tags: a comparison and an arrow are plain', () => {
  const kinds = (language: 'js' | 'tsx') =>
    tokenize('a <b => 1', language)
      .filter((token) => token.kind !== 'plain')
      .map((token) => token.kind);
  expect(kinds('js')).toEqual(['number']);
  expect(kinds('tsx')).toEqual(['tag', 'tag', 'number']);
});
