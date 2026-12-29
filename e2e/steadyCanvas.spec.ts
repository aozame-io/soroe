/** 別のストーリーやドキュメントを開くとき、空の画面や描きかけの画面を挟まない。 */
import { expect, test } from './fixtures';

test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'the frames that are painted differ by engine',
);

/** iframe の中で、画面に描かれた 1 コマごとに、見えていたものを書き留める（同じ間は 1 回だけ）。 */
const watchFrames = (): void => {
  const seen: string[] = [];
  Reflect.set(globalThis, 'seenFrames', seen);
  const look = (): void => {
    const label = document.querySelector('#storybook-root button')?.className ?? '';
    const isDocs = document.querySelector('#docs-root')?.childElementCount !== 0;
    const text = isDocs ? 'docs' : (/primary|secondary/u.exec(label)?.[0] ?? 'empty');
    const waiting = [...document.querySelectorAll('.docs-story')].some(
      (el) => el.textContent === '',
    );
    const frame = `${text}${waiting ? ' (a story is missing)' : ''}`;
    if (seen.at(-1) !== frame) seen.push(frame);
    requestAnimationFrame(look);
  };
  look();
};

test('goes from one entry to the next without an empty or half-drawn canvas', async ({
  catalog,
  page,
}) => {
  await catalog.open('react', 'path=/story/components-button--primary');
  await expect(catalog.previewRoot().getByRole('button')).toBeVisible();
  const frame = page.frame({ url: /iframe\.html/u });
  if (frame === null) throw new Error('no canvas');
  await frame.evaluate(watchFrames);
  await catalog.sidebarItem('components-button--secondary').click();
  await expect(page).toHaveURL(/button--secondary/u);
  await page.waitForTimeout(500);
  await catalog.sidebarItem('components-button--docs').click();
  await expect(frame.locator('#docs-root h1')).toBeVisible();
  await page.waitForTimeout(500);
  await catalog.sidebarItem('components-button--primary').click();
  await expect(catalog.previewRoot().getByRole('button')).toBeVisible();
  await page.waitForTimeout(500);
  const seen = await frame.evaluate((): unknown => Reflect.get(globalThis, 'seenFrames'));
  expect(seen).toEqual(['primary', 'secondary', 'docs', 'primary']);
});
