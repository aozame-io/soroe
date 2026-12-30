/**
 * `<Image src="/logo.svg">` in a catalog that is served under a folder (GitHub Pages, a preview of
 * a branch): the file of `public/` is in the catalog's own folder, not at the root of the site.
 */
import { afterEach, expect, test } from 'bun:test';

import { ORIGIN, setupDom } from '../../support/dom';

setupDom();
const { getImageProps } = await import('../../../src/compile/frameworks/nextjs/mocks/image');

const at = (path: string): void => {
  history.replaceState(null, '', `${ORIGIN}${path}`);
};
afterEach(() => at('/'));
const srcOf = (src: string): unknown =>
  getImageProps({ src, alt: '', width: 1, height: 1 }).props.src;

test('under a folder, a path from the root is a path from the catalog', () => {
  at('/docs/catalog/iframe.html?id=a--b');
  expect(srcOf('/logo.svg')).toBe('/docs/catalog/logo.svg');
  expect(srcOf('/img/a b.png')).toBe('/docs/catalog/img/a b.png');
});

test('at the root of the site, and for other addresses, nothing changes', () => {
  at('/iframe.html?id=a--b');
  expect(srcOf('/logo.svg')).toBe('/logo.svg');
  at('/docs/iframe.html');
  expect(srcOf('//cdn.example/logo.svg')).toBe('//cdn.example/logo.svg');
  expect(srcOf('https://cdn.example/logo.svg')).toBe('https://cdn.example/logo.svg');
  expect(srcOf('./assets/logo-1a2b.svg')).toBe('./assets/logo-1a2b.svg');
  expect(srcOf('data:image/png;base64,AA==')).toBe('data:image/png;base64,AA==');
});

test('a loader and `overrideSrc` say the address themselves', () => {
  at('/docs/iframe.html');
  const loader = ({ src }: { src: string }): string => `https://img.example${src}`;
  const props = { alt: '', width: 1, height: 1 };
  expect(getImageProps({ ...props, src: '/a.png', loader }).props.src).toBe(
    'https://img.example/a.png',
  );
  expect(getImageProps({ ...props, src: '/a.png', overrideSrc: '/b.png' }).props.src).toBe(
    '/b.png',
  );
});
