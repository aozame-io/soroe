/**
 * A composed catalog that needs a login: the sidebar's "Sign in", and loading it afterwards.
 * And one that does not load: the sidebar says so, and can try again.
 */
import { beforeAll, expect, spyOn, test } from 'bun:test';

import { setupDom, waitFor } from '../../support/dom';
import { $, $$, bootManager, entry, managerConfigScript, path } from '../../support/managerBoot';

setupDom(
  managerConfigScript({
    refs: [
      { id: 'private', title: 'Private', url: 'https://private.example' },
      { id: 'cookie', title: 'Cookie', url: 'https://cookie.example' },
      { id: 'gone', title: 'Gone', url: 'https://gone.example' },
    ],
  }),
);

const LOGIN = 'https://private.example/login';
const refIndex = (): Response =>
  Response.json({
    v: 5,
    entries: { 'card--basic': { id: 'card--basic', title: 'Card', name: 'Basic', type: 'story' } },
  });
const refused = (): Response => new Response('no', { status: 401 });
let signedIn = false;
let back = false;
const asked: string[] = [];

function answer(url: string, init?: RequestInit): Response | undefined {
  if (!url.includes('.example/')) return undefined;
  asked.push(`${init?.credentials ?? ''} ${url}`);
  const cookies = init?.credentials === 'include';
  if (url === 'https://cookie.example/index.json') return cookies ? refIndex() : refused();
  if (url === 'https://private.example/index.json')
    return signedIn && cookies ? refIndex() : Response.json({ loginUrl: LOGIN }, { status: 401 });
  if (back && url === 'https://gone.example/index.json') return refIndex();
  return url.startsWith('https://gone.example/') ? refused() : new Response('', { status: 404 });
}

beforeAll(async () => {
  spyOn(console, 'warn').mockImplementation(() => undefined);
  await bootManager({
    url: '/?path=/story/private_card--basic',
    entries: [entry('Button', 'Primary')],
    fetchOther: answer,
  });
});

const branches = (): string[] => $$('.soroe-branch').map((b) => b.textContent);
const block = (): string[] => $$('.soroe-ref-login').map((b) => b.textContent);

test('asks without cookies first, then with them', () => {
  expect(asked.filter((a) => a.includes('cookie.example/index.json'))).toEqual([
    'omit https://cookie.example/index.json',
    'include https://cookie.example/index.json',
  ]);
  expect(branches()).toContain('Cookie');
});

const GONE = 'GoneThis catalog could not be loaded. https://gone.exampleTry again';

test('a catalog that says where to sign in has a button; one that did not load is named with its address', () => {
  expect(block()).toEqual(['PrivateSign in to browse this catalog.Sign in', GONE]);
  expect($('.soroe-ref-login a').getAttribute('href')).toBe('https://gone.example');
  expect(branches()).not.toContain('Private');
  expect(branches()).not.toContain('Gone');
});

test('a blocked pop-up is reported', () => {
  const open = spyOn(globalThis.window, 'open').mockReturnValue(null);
  $('.soroe-ref-login button').click();
  expect(open).toHaveBeenCalledWith(LOGIN, 'soroe_auth_private', 'resizable,scrollbars');
  expect(document.body.textContent).toContain('The browser blocked the sign-in window');
  open.mockRestore();
});

test('loads the catalog once the login window closes, and goes to the story of the link', async () => {
  const child = { closed: false };
  const open = spyOn(globalThis.window, 'open').mockReturnValue(child as unknown as Window);
  $('.soroe-ref-login button').click();
  await Bun.sleep(600);
  expect(branches()).not.toContain('Private');
  signedIn = true;
  child.closed = true;
  await waitFor(() => branches().includes('Private'));
  expect(block()).toEqual([GONE]);
  expect(path()).toBe('/story/private_card--basic');
  open.mockRestore();
});

test('"Try again" loads a catalog that is back', async () => {
  $('.soroe-ref-login button').click();
  await waitFor(() => asked.filter((a) => a.includes('gone.example/index.json')).length >= 4);
  expect(block()).toEqual([GONE]);
  back = true;
  $('.soroe-ref-login button').click();
  await waitFor(() => branches().includes('Gone'));
  expect(block()).toEqual([]);
});
