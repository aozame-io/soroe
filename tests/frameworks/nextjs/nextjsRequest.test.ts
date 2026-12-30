/**
 * The Next.js adapter's `next/link`, `next/form`, `next/headers` and `next/cache` mocks in the
 * browser (happy-dom + React), as Storybook's `@storybook/nextjs-vite` mocks them.
 */
import { describe, expect, test } from 'bun:test';

import React from 'react';

// oxlint-disable-next-line import/no-namespace -- next/cache のモックをモジュールの形のまま確かめる
import * as cache from '../../../src/compile/frameworks/nextjs/mocks/cache';
import { marker } from '../../../src/compile/frameworks/nextjs/mocks/empty';
import Form from '../../../src/compile/frameworks/nextjs/mocks/form';
import {
  cookies,
  draftMode,
  headers,
  resetHeaders,
} from '../../../src/compile/frameworks/nextjs/mocks/headers';
import Link, {
  linkAction,
  normalizePath,
  useLinkStatus,
} from '../../../src/compile/frameworks/nextjs/mocks/link';
import { getRouter } from '../../../src/compile/frameworks/nextjs/mocks/navigation';
import { getRouter as getPagesRouter } from '../../../src/compile/frameworks/nextjs/mocks/router';
import { formatHref, toQuery } from '../../../src/compile/frameworks/nextjs/mocks/state';
import { flush } from '../../support/dom';
import { actions, enter, show } from '../../support/nextjs';

describe('next/link and next/form', () => {
  test('link clicks call next/link::Link; forms go to the story router', async () => {
    const el = await show(
      () =>
        React.createElement(
          'div',
          null,
          React.createElement(Link, { href: '/plain/', id: 'plain' }, 'plain'),
          React.createElement(
            Link,
            {
              href: { pathname: '/obj', query: { q: ['1', '2'] }, hash: 'top' },
              replace: true,
              scroll: false,
              id: 'obj',
            },
            'object',
          ),
          React.createElement(
            Link,
            {
              href: '/clicked',
              id: 'clicked',
              onClick: (e: { preventDefault: () => void }) => {
                e.preventDefault();
              },
            },
            'own click',
          ),
          React.createElement(
            Link,
            { href: '/legacy', legacyBehavior: true },
            React.createElement('a', { id: 'legacy' }, 'legacy'),
          ),
          React.createElement(
            Link,
            { href: '/kept', legacyBehavior: true, passHref: true },
            React.createElement('span', { id: 'span', onClick: () => undefined }, 'span'),
          ),
          React.createElement(
            Form,
            { action: '/search', id: 'get' },
            React.createElement('input', { name: 'q', defaultValue: 'shoes' }),
          ),
          React.createElement(Form, {
            action: '/swap',
            id: 'replace',
            replace: true,
            scroll: true,
          }),
          React.createElement(Form, {
            action: '/own',
            id: 'own',
            onSubmit: (e: { preventDefault: () => void }) => {
              e.preventDefault();
            },
          }),
          React.createElement(Form, { action: () => undefined, id: 'fn' }),
        ),
      { appDirectory: true },
    );
    const click = (sel: string): void => {
      el.querySelector(sel)?.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
      );
    };
    const submit = (sel: string): void => {
      el.querySelector(sel)?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      );
    };
    ['#plain', '#obj', '#clicked', '#legacy', '#span'].forEach((sel) => {
      click(sel);
    });
    ['#get', '#replace', '#own'].forEach((sel) => {
      submit(sel);
    });
    await flush();
    expect(linkAction.mock.calls.map(([href]) => href)).toEqual([
      '/plain',
      '/obj?q=1&q=2#top',
      '/legacy',
      '/kept',
    ]);
    expect(linkAction.mock.calls[1]?.[1]).toMatchObject({ replace: true, scroll: false });
    expect(getRouter().push.mock.calls).toEqual([['/search?q=shoes']]);
    expect(getRouter().replace.mock.calls).toEqual([['/swap?', { scroll: true }]]);
    expect(el.querySelector('#legacy')?.getAttribute('href')).toBe('/legacy');
    expect(el.querySelector('#span')?.getAttribute('href')).toBe('/kept');
    expect(useLinkStatus()).toEqual({ pending: false });

    // Pages Router stories: forms push through next/router
    const pagesForm = await show(() => React.createElement(Form, { action: '/p', id: 'p' }), {});
    pagesForm
      .querySelector('#p')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(getPagesRouter().push.mock.calls).toEqual([['/p?', undefined, undefined]]);

    expect(normalizePath('/a/?x#y')).toBe('/a?x#y');
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('rel/')).toBe('rel/');
    expect(formatHref({ pathname: null, hash: '#x' })).toBe('#x');
    expect(formatHref({})).toBe('');
    expect(toQuery('x')).toEqual({});
  });
});

describe('next/headers, next/cache, server-only', () => {
  test('writable headers() and cookies() with spied methods, reset per story', () => {
    enter({});
    const jar = cookies();
    jar.set('added', '1');
    jar.set({ name: 'lang', value: 'ja jp' });
    headers().set('accept-language', 'ja');
    expect([
      jar.get('added'),
      jar.get({ name: 'missing', value: '' }),
      jar.getAll().length,
    ]).toEqual([{ name: 'added', value: '1' }, undefined, 2]);
    expect([
      jar.getAll('lang'),
      jar.getAll({ name: 'added', value: '' }),
      jar.has('lang'),
      jar.size,
    ]).toEqual([[{ name: 'lang', value: 'ja jp' }], [{ name: 'added', value: '1' }], true, 2]);
    expect(headers().get('cookie')).toBe('added=1; lang=ja%20jp');
    expect(jar.delete('added')).toBe(true);
    expect(jar.delete(['lang', 'none'])).toEqual([true, false]);
    jar.set('x', 'y');
    expect([...jar.clear()]).toEqual([]);
    expect(jar.get.mock.calls).toEqual([['added'], [{ name: 'missing', value: '' }]]);
    expect(headers().get.getMockName()).toBe('next/headers::headers().get');
    expect(actions()).toContain('next/headers::cookies().set');
    expect(draftMode()).toMatchObject({ isEnabled: false });
    draftMode().enable();
    draftMode().disable();

    // Next story: empty again; cookies are read from the cookie header
    enter({});
    expect(cookies().size).toBe(0);
    headers().set('cookie', 'a=1; flag; b=x%3Dy');
    enter({});
    expect(cookies().size).toBe(0);
    resetHeaders();
    headers().set('cookie', 'a=1; flag; b=x%3Dy; ');
    expect(cookies().getAll()).toEqual([
      { name: 'a', value: '1' },
      { name: 'flag', value: 'true' },
      { name: 'b', value: 'x=y' },
    ]);
  });

  test('next/cache exports are named spies', async () => {
    cache.revalidatePath('/a');
    cache.revalidateTag('t');
    cache.updateTag('t');
    cache.refresh();
    cache.unstable_noStore();
    cache.cacheLife('hours');
    cache.cacheTag('a', 'b');
    const f = async (): Promise<number> => 1;
    expect(cache.unstable_cache(f)).toBe(f);
    expect(cache.unstable_cacheLife).toBe(cache.cacheLife);
    expect(cache.io()).toMatchObject({ status: 'fulfilled' });
    await cache.navigation();
    await cache.prefetch();
    expect([cache.navigation.mock.calls.length, cache.prefetch.mock.calls.length]).toEqual([1, 1]);
    expect(cache.default.revalidatePath.getMockName()).toBe('next/cache::revalidatePath');
    expect(actions()).toContain('next/cache::revalidatePath');
    expect(marker).toBe(true);
  });
});
