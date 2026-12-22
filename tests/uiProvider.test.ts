/** What `UiProvider` puts on the page, with and without the styles that the build gives it. */
import { afterAll, expect, mock, test } from 'bun:test';
import { join } from 'node:path';

import { setupDom } from './dom';

setupDom();
const { jsx, render } = await import('#preact');
const { UiProvider } = await import('../packages/ui/jsx/index');

const give = (providerStyles: string): Promise<void> =>
  Promise.resolve(
    mock.module(join(import.meta.dir, '../packages/ui/jsx/lib/providerStyles.ts'), () => ({
      providerStyles,
    })),
  );
afterAll(() => give(''));

function draw(props: { nonce?: string; styles?: boolean }): string {
  const box = document.createElement('div');
  render(jsx(UiProvider, { ...props, children: 'App' }), box);
  return box.innerHTML;
}

test('it adds nothing where a bundler brings the styles', () => {
  expect(draw({ nonce: 'x' })).toBe('App');
});

test('it writes the styles that the build gave it, unless the page has them', async () => {
  await give('a > b {}');
  expect(draw({ nonce: 'x' })).toBe('<style nonce="x">a > b {}</style>App');
  expect(draw({ styles: false })).toBe('App');
});
