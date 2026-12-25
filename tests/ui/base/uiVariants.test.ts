/** What the options of the design system's JSX components change: classes, attributes and content. */
import { describe, expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { setupDom, waitFor } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const dom = await import('#ui');
const ui = await import('../../../packages/ui/jsx/index');
const { Icon } = await import('../../../packages/ui/jsx/icon');
const { CheckIcon, EllipsisIcon } = await import('../../../packages/icons/src/icons');

function draw(view: ComponentChildren): HTMLElement {
  const box = document.createElement('div');
  document.body.replaceChildren(box);
  render(view, box);
  const { firstElementChild } = box;
  if (!(firstElementChild instanceof Element)) throw new Error('nothing was drawn');
  return firstElementChild as HTMLElement;
}
/** The class names without their prefix: the part, then what is special about it. */
const looks = (...views: ComponentChildren[]): string[] =>
  views.map((view) => (draw(view).getAttribute('class') ?? '').replaceAll('soroe-', ''));
const attributes = (el: Element | null, ...names: string[]): (string | null)[] =>
  names.map((name) => el?.getAttribute(name) ?? null);
const nothing = (): void => undefined;
const children = 'text';

describe('how a part looks', () => {
  test('a button says with its tone how much it matters', () => {
    const { Button, ButtonLink } = ui;
    expect(
      looks(
        jsx(Button, { children }),
        jsx(Button, { tone: 'neutral', children }),
        jsx(Button, { tone: 'primary', children }),
        jsx(Button, { tone: 'danger', className: 'mine', children }),
        jsx(ButtonLink, { href: '/', children }),
        jsx(ButtonLink, { href: '/', tone: 'primary', children }),
      ),
    ).toEqual(['btn', 'btn', 'btn is-primary', 'btn is-danger mine', 'btn', 'btn is-primary']);
  });

  test('a badge, a dot and a notice show only a tone that says something', () => {
    const { Badge, Dot, Notice } = ui;
    expect(
      looks(
        jsx(Badge, { children }),
        jsx(Badge, { tone: 'danger', children }),
        jsx(Dot, { tone: 'neutral' }),
        jsx(Dot, { tone: 'success' }),
        jsx(Notice, { children }),
        jsx(Notice, { tone: 'info', children }),
        jsx(Notice, { tone: 'warning', children }),
      ),
    ).toEqual([
      'badge',
      'badge is-danger',
      'dot',
      'dot is-success',
      'notice',
      'notice',
      'notice is-warning',
    ]);
    expect(attributes(draw(jsx(Notice, { children })), 'role')).toEqual([null]);
  });

  test('fields: one line, several, code, wrong', () => {
    const { TextField, TextArea, Select } = ui;
    expect(
      looks(
        jsx(TextField, {}),
        jsx(TextField, { invalid: true }),
        jsx(TextArea, {}),
        jsx(TextArea, { code: true }),
        jsx(TextArea, { invalid: true, className: 'mine' }),
        jsx(Select, {}),
        jsx(Select, { invalid: true }),
      ),
    ).toEqual([
      'input',
      'input is-invalid',
      'input',
      'input is-code',
      'input is-invalid mine',
      'input',
      'input is-invalid',
    ]);
    expect(attributes(draw(jsx(TextField, {})), 'type')).toEqual(['text']);
    expect(attributes(draw(jsx(TextField, { type: 'date' })), 'type')).toEqual(['date']);
  });

  test('a stack: below or beside each other, how far apart, and where', () => {
    const { Stack } = ui;
    expect(
      looks(
        jsx(Stack, { children }),
        jsx(Stack, { gap: 'l', align: 'start', children }),
        jsx(Stack, { row: true, children }),
        jsx(Stack, { row: true, gap: 's', align: 'between', className: 'mine', children }),
      ),
    ).toEqual(['stack', 'stack', 'stack is-row', 'stack is-row is-s is-between mine']);
  });

  test('a heading has the size of its level, a card keeps its attributes', () => {
    const { Card, Heading } = ui;
    expect(
      looks(
        jsx(Heading, { level: 1, children }),
        jsx(Heading, { level: 2, children }),
        jsx(Heading, { level: 3, children }),
        jsx(Card, { className: 'mine', children }),
      ),
    ).toEqual(['heading is-1', 'heading is-2', 'heading', 'card mine']);
    expect(attributes(draw(jsx(Card, { id: 'c', children })), 'id')).toEqual(['c']);
  });

  test('an icon has its size, its own drawing, and no name', () => {
    expect(
      looks(
        jsx(Icon, { name: 'check' }),
        jsx(Icon, { name: CheckIcon, size: 's' }),
        jsx(Icon, { name: jsx(CheckIcon, {}), size: 'l' }),
      ),
    ).toEqual(['icon is-m', 'icon is-s', 'given is-l']);
    const own = draw(jsx(Icon, { name: { svg: '<circle r="3"/>' } }));
    expect(attributes(own, 'viewBox', 'aria-hidden')).toEqual(['0 0 16 16', 'true']);
    expect(attributes(own.querySelector('circle'), 'r')).toEqual(['3']);
  });
});

describe('buttons and dialogs', () => {
  test('a button opens or closes a dialog by its id, without a script', () => {
    const about = (more: { opens?: string; closes?: string }): (string | null)[] =>
      attributes(draw(jsx(ui.Button, { ...more, children })), 'command', 'commandfor', 'type');
    expect(about({ opens: 'd' })).toEqual(['show-modal', 'd', 'button']);
    expect(about({ closes: 'd' })).toEqual(['close', 'd', 'button']);
    expect(about({})).toEqual([null, null, 'button']);
    expect(attributes(draw(jsx(ui.IconButton, { icon: 'close', label: 'Close' })), 'type')).toEqual(
      ['button'],
    );
  });

  test('a link that looks like a button is a link: a new tab only where it is asked for', () => {
    const link = draw(jsx(ui.ButtonLink, { href: '/docs', children }));
    expect(link.textContent).toBe('text');
    expect(attributes(link, 'href', 'target')).toEqual(['/docs', null]);
    const other = draw(jsx(ui.ButtonLink, { href: '/docs', target: '_blank', children }));
    expect(attributes(other, 'target')).toEqual(['_blank']);
  });

  test('a dialog without a description refers to none', () => {
    const { Dialog } = ui;
    const plain = draw(jsx(Dialog, { id: 'd', title: 'T' }));
    expect(attributes(plain, 'class', 'aria-describedby')).toEqual([
      'soroe-dialog soroe-shows',
      null,
    ]);
    expect(plain.querySelectorAll('p')).toHaveLength(0);
    expect(looks(jsx(Dialog, { id: 'd', title: 'T', wide: true }))).toEqual([
      'dialog shows is-wide',
    ]);
  });

  test('an error is read at once only when it is an alert', () => {
    const { ErrorBox } = ui;
    expect(attributes(draw(jsx(ErrorBox, { children })), 'role')).toEqual([null]);
    expect(attributes(draw(jsx(ErrorBox, { alert: true, children })), 'role')).toEqual(['alert']);
    expect(attributes(dom.errorBox(children), 'role')).toEqual([null]);
  });

  test('a field for code, and one that is marked as wrong, made without JSX', () => {
    const area = dom.textArea({});
    expect(area.className).toBe('soroe-input');
    expect(dom.textArea({}, true).className).toBe('soroe-input is-code');
    dom.setInvalid(area, true);
    expect(attributes(area, 'class', 'aria-invalid')).toEqual(['soroe-input is-invalid', 'true']);
    dom.setInvalid(area, false);
    expect(attributes(area, 'class', 'aria-invalid')).toEqual(['soroe-input', null]);
  });
});

describe('menus', () => {
  test('an item is an action or a toggle, with a check mark, an icon and its shortcut', () => {
    const { MenuItem } = ui;
    const item = (more: { checked?: boolean; icon?: 'copy'; keys?: string }): unknown[] => {
      const el = draw(jsx(MenuItem, { title: 'Copy', onClick: nothing, ...more }));
      return [
        ...attributes(el, 'role', 'aria-checked'),
        el.querySelectorAll('.soroe-menu-check svg').length,
        el.querySelectorAll('svg').length,
        el.querySelector('kbd')?.textContent,
      ];
    };
    expect(item({})).toEqual(['menuitem', null, 0, 0, undefined]);
    expect(item({ checked: true })).toEqual(['menuitemcheckbox', 'true', 1, 1, undefined]);
    expect(item({ checked: false })).toEqual(['menuitemcheckbox', 'false', 0, 0, undefined]);
    expect(item({ icon: 'copy', keys: 'C' })).toEqual(['menuitem', null, 0, 1, 'C']);
  });

  test('a menu has the name of its button, and its button the name that an icon hides', () => {
    const { Menu, MenuItem } = ui;
    const items = jsx(MenuItem, { title: 'Copy', onClick: nothing });
    const parts = (menu: HTMLElement): unknown[] => [
      ...attributes(menu.querySelector('summary'), 'class', 'title', 'aria-label', 'aria-haspopup'),
      menu.querySelector('summary')?.textContent,
      ...attributes(menu.querySelector('[role="menu"]'), 'class', 'aria-label'),
    ];
    expect(parts(draw(jsx(Menu, { label: 'More', children: items })))).toEqual([
      'soroe-btn',
      null,
      null,
      'menu',
      'More',
      'soroe-menu-body soroe-pops',
      'More',
    ]);
    const icon = jsx(EllipsisIcon, {});
    expect(parts(draw(jsx(Menu, { label: 'More', icon, align: 'end', children: items })))).toEqual([
      'soroe-icon-btn',
      'More',
      'More',
      'menu',
      '',
      'soroe-menu-body soroe-pops is-end',
      'More',
    ]);
  });

  test('a menu closes with Escape, and a field in it has a label', async () => {
    const { Menu, MenuField, Select } = ui;
    const field = jsx(MenuField, { label: 'Size', children: jsx(Select, {}) });
    const menu = draw(jsx(Menu, { label: 'More', children: field })) as HTMLDetailsElement;
    expect(menu.querySelector('label')?.textContent).toBe('Size');
    expect(menu.querySelectorAll('label select')).toHaveLength(1);
    // the keys are taken once the menu is on the page
    await waitFor(() => {
      menu.open = true;
      menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return !menu.open;
    });
  });
});

describe('tabs, tables and forms', () => {
  test('tabs refer to a view only when they have an id to name it by', () => {
    const items = [
      { id: 'a', title: 'A' },
      { id: 'b', title: 'B' },
    ];
    const row = (id?: string): Element => {
      const own = id === undefined ? {} : { id };
      return draw(
        jsx(ui.Tabs<string>, { ...own, label: 'L', items, selected: 'b', onSelect: nothing }),
      );
    };
    expect(attributes(row(), 'role', 'aria-label')).toEqual(['tablist', 'L']);
    const tabs = (id?: string): unknown[] =>
      [...row(id).children].map((el) => attributes(el, 'class', 'type', 'id', 'aria-controls'));
    expect(tabs()).toEqual([
      ['soroe-tab', 'button', null, null],
      ['soroe-tab is-active', 'button', null, null],
    ]);
    expect(tabs('t')).toEqual([
      ['soroe-tab', 'button', 't-tab-a', null],
      ['soroe-tab is-active', 'button', 't-tab-b', 't-panel'],
    ]);
    const panel = draw(jsx(ui.TabPanel, { tabs: 't', selected: 'b', children }));
    expect(attributes(panel, 'role', 'id')).toEqual(['tabpanel', 't-panel']);
  });

  test('a wide table is a named region that the keyboard can scroll', () => {
    const table = draw(jsx(ui.Table, { label: 'Props', children: jsx('tbody', {}) }));
    expect(attributes(table, 'role', 'aria-label', 'tabindex')).toEqual(['region', 'Props', '0']);
    expect(table.querySelectorAll('table > tbody')).toHaveLength(1);
  });

  test('a form field leaves out what it was not given, empty text too', () => {
    const { FormField, TextField } = ui;
    const field = (hint?: ComponentChildren): HTMLElement =>
      draw(
        jsx(FormField, { id: 'x', label: 'Name', hint, children: (own) => jsx(TextField, own) }),
      );
    ([undefined, null, false, ''] as const).forEach((hint) => {
      const el = field(hint);
      expect(el.querySelectorAll('p, .soroe-required')).toHaveLength(0);
      expect(attributes(el.querySelector('input'), 'aria-describedby')).toEqual([null]);
    });
    expect(field('Short').querySelector('p')?.textContent).toBe('Short');
  });

  test('a disclosure starts closed, a switch says what it is', () => {
    const more = draw(jsx(ui.Disclosure, { title: 'More', children }));
    expect(more.hasAttribute('open')).toBe(false);
    const own = draw(jsx(ui.Switch, { checked: true, onChange: nothing, children }));
    expect(attributes(own.querySelector('input'), 'type', 'role')).toEqual(['checkbox', 'switch']);
  });
});
