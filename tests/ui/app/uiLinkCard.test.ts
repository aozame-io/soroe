/** LinkCard: what a page says about itself, shown where its link was pasted. None of it can be trusted. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const href = 'https://www.shop.example/beans?id=1';

describe('the words', () => {
  test('title, description, and the site with its host', () => {
    draw(ui.LinkCard, {
      href,
      title: 'Coffee beans',
      description: 'Two kinds.',
      siteName: 'Example Shop',
      target: '_blank',
      rel: 'nofollow',
    });
    const link = one('a');
    expect(link.textContent).toBe('Coffee beans');
    expect(link.getAttribute('href')).toBe(href);
    expect([link.getAttribute('target'), link.getAttribute('rel')]).toEqual(['_blank', 'nofollow']);
    expect(all('p').map((p) => p.textContent)).toEqual([
      'Two kinds.',
      'Example Shop · shop.example',
    ]);
    expect(all('img')).toEqual([]);
  });
  test('a page that says nothing about itself is its address', () => {
    draw(ui.LinkCard, { href, title: '', description: '', image: '', icon: '' });
    expect(one('a').textContent).toBe(href);
    expect(all('p').map((p) => p.textContent)).toEqual(['shop.example']);
  });
  test('a site that is called like its host is said once', () => {
    draw(ui.LinkCard, { href, siteName: 'shop.example' });
    expect(one('p').textContent).toBe('shop.example');
  });
  test('while it loads, the address can be followed already', () => {
    draw(ui.LinkCard, { href, loading: true });
    expect(one('a').getAttribute('href')).toBe(href);
    expect(one('[aria-busy="true"]').querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe('the address', () => {
  test('a path of the own site is a link without a host', () => {
    draw(ui.LinkCard, { href: '/beans', title: 'Beans' });
    expect(one('a').getAttribute('href')).toBe('/beans');
    expect(all('p')).toEqual([]);
  });
  test.each([
    ['java', 'script:alert(1)'].join(''),
    'data:text/html,x',
    'file:///etc/x',
    'https://',
  ])('nothing can be followed at %s', (address) => {
    draw(ui.LinkCard, { href: address, title: 'Beans' });
    expect(one('a').hasAttribute('href')).toBe(false);
  });
  test('a host that only looks like another one shows what it is', () => {
    draw(ui.LinkCard, { href: 'https://аpple.com/', siteName: 'Apple' });
    expect(one('p').textContent).toStartWith('Apple · xn--');
  });
});

describe('the pictures', () => {
  const pictures = {
    href,
    title: 'Beans',
    image: 'https://shop.example/a.png',
    imageAlt: 'A bag',
    icon: 'https://shop.example/i.png',
  };
  test('do not tell the other site where its link is read', () => {
    draw(ui.LinkCard, { ...pictures, card: 'large' as const });
    expect(all('img').map((img) => img.getAttribute('alt'))).toEqual(['A bag', '']);
    all('img').forEach((img) => {
      expect(img.getAttribute('referrerpolicy')).toBe('no-referrer');
    });
    expect(all('[class*="is-large"]')).toHaveLength(1);
  });
  test('one that cannot be loaded leaves no hole, and the next address gets its own try', async () => {
    draw(ui.LinkCard, pictures);
    one('img[alt="A bag"]').dispatchEvent(new Event('error'));
    await flush(60);
    expect(all('img')).toHaveLength(1);
    draw(ui.LinkCard, { ...pictures, image: 'https://shop.example/b.png' });
    await flush(60);
    expect(all('img')).toHaveLength(2);
  });
});

test('the actions are outside the link', () => {
  draw(ui.LinkCard, { href, title: 'Beans', actions: 'Remove' });
  expect(one('a').textContent).toBe('Beans');
  expect(one('.soroe-actions').textContent).toBe('Remove');
});
