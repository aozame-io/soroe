/** The pages at the start of the layout of an app: folded to icons, and with an edge to drag. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { jsx } = await import('#preact');

afterEach(clear);

const page = { title: 'Shop', children: 'Orders' };
/** Long enough for the effects of what was just drawn: the parts start to listen in them. */
const drawn = (): Promise<void> => flush(60);
const expanded = (el: HTMLElement): string | null => el.getAttribute('aria-expanded');
const toggleOf = (name: string): HTMLElement => one(`button[aria-label="${name}"][aria-expanded]`);

describe('pages folded to a row of icons', () => {
  const items = [
    { title: 'Orders', href: '#orders', current: true, items: [{ title: 'Late', href: '#late' }] },
    { title: 'Products', href: '#products' },
  ];
  test('`navCollapsible="rail"` keeps them, as icons with their titles as names', async () => {
    const nav = jsx(ui.NavList, { label: 'Pages', items });
    draw(ui.AppLayout, { ...page, nav, navCollapsible: 'rail' as const });
    await drawn();
    expect(all('.soroe-side a').map((a) => a.textContent)).toEqual(['Orders', 'Late', 'Products']);
    one('.soroe-side a').focus();
    const focused = document.activeElement;
    toggleOf('Menu').click();
    await drawn();
    expect(one('.soroe-side').className).toBe('soroe-side is-rail');
    expect(one('.soroe-app-layout').className).toBe('soroe-app-layout has-nav');
    expect(expanded(toggleOf('Menu'))).toBe('false');
    const links = all('.soroe-side a');
    // The first letter stands for an item without an icon; the pages below are not in the row
    expect(links.map((a) => [a.title, a.textContent])).toEqual([
      ['Orders', 'OOrders'],
      ['Products', 'PProducts'],
    ]);
    expect(links[0]?.getAttribute('aria-current')).toBe('page');
    expect(one('.soroe-side .soroe-nav-letter').getAttribute('aria-hidden')).toBe('true');
    // It can still be used, so the focus is not taken out of it
    expect(document.activeElement).not.toBe(toggleOf('Menu'));
    expect(focused).toBeDefined();
    // The drawer of a narrow window keeps the whole list
    expect(all('dialog a').map((a) => a.textContent)).toEqual(['Orders', 'Late', 'Products']);
  });
  test('a `NavList` is `compact` by itself too, and `compact={false}` keeps it whole in a rail', () => {
    draw(ui.NavList, { label: 'Pages', items, compact: true });
    expect(one('ul').className).toBe('soroe-nav is-compact');
    expect(all('a').length).toBe(2);
    clear();
    draw(ui.NavList, {
      label: 'Pages',
      items: [{ title: 'Orders', href: '#o', icon: jsx('i', {}) }],
    });
    expect([one('ul').className, one('a').title, one('a').textContent]).toEqual([
      'soroe-nav',
      '',
      'Orders',
    ]);
  });
});

describe('pages with an edge to drag', () => {
  test('`navResizable` gives them a handle and a width, which the keys change', async () => {
    const onNavWidthChange = mock();
    draw(ui.AppLayout, { ...page, nav: 'Pages', navResizable: true, onNavWidthChange });
    await drawn();
    const handle = named('Resize Menu');
    const side = one('.soroe-side');
    expect([
      side.style.width,
      handle.getAttribute('aria-valuenow'),
      handle.getAttribute('aria-valuemin'),
      handle.getAttribute('aria-valuemax'),
      handle.getAttribute('aria-controls'),
      handle.className,
    ]).toEqual(['220px', '220', '180', '480', side.id, 'soroe-handle is-start']);
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await drawn();
    expect(one('.soroe-side').style.width).toBe('236px');
    expect(onNavWidthChange.mock.calls).toEqual([[236]]);
  });
  test('without it the pages have the width of the styles; the app may keep the width', () => {
    draw(ui.AppLayout, { ...page, nav: 'Pages' });
    expect([one('.soroe-side').style.width, all('[role="separator"]')]).toEqual(['', []]);
    clear();
    draw(ui.AppLayout, { ...page, nav: 'Pages', navResizable: true, navWidth: 900 });
    expect(one('.soroe-side').style.width).toBe('480px');
  });
  test('folded to icons, they have no handle and no width of their own', async () => {
    const props = { ...page, nav: 'Pages', navResizable: true, navCollapsible: 'rail' as const };
    draw(ui.AppLayout, props);
    await drawn();
    toggleOf('Menu').click();
    await drawn();
    expect([one('.soroe-side').style.width, all('[role="separator"]')]).toEqual(['', []]);
    // Whole again, the new handle listens too
    toggleOf('Menu').click();
    await drawn();
    named('Resize Menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await drawn();
    expect(one('.soroe-side').style.width).toBe('480px');
  });
});
