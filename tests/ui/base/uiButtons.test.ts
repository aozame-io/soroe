/** The looks a button can have besides its tone, and what a choice passes on to its input. */
import { describe, expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/soroe');

function draw(view: ComponentChildren): HTMLElement {
  const box = document.createElement('div');
  render(view, box);
  return box.firstElementChild as HTMLElement;
}
const looks = (...views: ComponentChildren[]): string[] =>
  views.map((view) => draw(view).className.replaceAll('soroe-', ''));
const nothing = (): void => undefined;
const children = 'text';

describe('buttons and choices', () => {
  test('a quiet button and a small one say so, with any tone, and as a link or a toggle', () => {
    const { Button, ButtonLink, ToggleButton } = ui;
    expect(
      looks(
        jsx(Button, { quiet: true, children }),
        jsx(Button, { size: 's', tone: 'primary', children }),
        jsx(Button, { quiet: true, size: 's', className: 'mine', children }),
        jsx(ButtonLink, { href: '/', quiet: true, size: 's', children }),
        jsx(ToggleButton, { pressed: true, onChange: nothing, quiet: true, children }),
      ),
    ).toEqual([
      'btn is-quiet',
      'btn is-primary look is-s',
      'btn is-quiet look is-s mine',
      'btn is-quiet look is-s',
      'btn is-quiet toggle',
    ]);
  });

  test('a choice hands the rest of its attributes to the input, and its title to the label', () => {
    const label = draw(
      jsx(ui.Choice, {
        type: 'checkbox',
        checked: true,
        disabled: true,
        title: 'Why',
        className: 'mine',
        'aria-label': 'Named',
        children,
      }),
    );
    expect([label.title, label.className]).toEqual(['Why', 'soroe-option mine']);
    const input = label.querySelector('input');
    expect([input?.title, input?.getAttribute('aria-label'), input?.type]).toEqual([
      '',
      'Named',
      'checkbox',
    ]);
    expect(input?.disabled).toBe(true);
  });
});
