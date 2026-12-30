/** The card that a build draws for the link to a story (src/ui/common/shareCard.tsx). */
import { beforeAll, expect, test } from 'bun:test';

import type { ShareCard } from '../../src/ui/common/shareCard';
import { setupDom } from '../support/dom';

setupDom('');

const card: ShareCard = {
  title: 'Button: Primary',
  description: 'Forms / Button',
  siteName: 'Acme',
  png: 'AAAA',
  width: 80,
  height: 40,
};
/** The drawing around the picture of the story, as SVG text. */
async function drawn(props: Partial<ShareCard>): Promise<string> {
  const draw: unknown = Reflect.get(globalThis, '__SOROE_SHARE__');
  if (typeof draw !== 'function') throw new Error('the page has no function to draw the card');
  await Reflect.apply(draw, undefined, [{ ...card, ...props }]);
  const src = document.querySelector('img')?.getAttribute('src') ?? '';
  return decodeURIComponent(src.slice(src.indexOf(',') + 1));
}

beforeAll(async () => {
  HTMLImageElement.prototype.decode = () => Promise.resolve();
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { ready: Promise.resolve(), add: () => undefined },
  });
  await import('../../src/ui/common/shareCard');
});

test('says which story it is, and in which catalog', async () => {
  await drawn({});
  expect(document.body.textContent).toBe('Button: PrimaryForms / ButtonAcme');
});

test('a small story stays small, in the middle', async () => {
  const svg = await drawn({});
  expect(svg).toContain('viewBox="0 0 320 320"');
  expect(svg).toContain('<image x="120" y="140" width="80" height="40"');
});

test('of a long page, the start is shown', async () => {
  const svg = await drawn({ width: 1000, height: 5000 });
  expect(svg).toContain('viewBox="0 0 1000 1000"');
  expect(svg).toContain('<image x="0" y="0" width="1000" height="5000"');
});
