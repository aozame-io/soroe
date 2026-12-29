/** 別のストーリーやドキュメントを開くとき、空の画面や描きかけの画面を挟まない。 */
import { expect, test } from './fixtures';
import { part } from './part';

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

/** 待っている間の背景を外したとき、キャンバスの中身がもう画面に描かれていたかを書き留める。 */
const watchFirstPaint = (): void => {
  const painted = new WeakSet<Document>();
  const look = (): void => {
    const frame = document.querySelector('iframe');
    const page = frame?.contentDocument ?? undefined;
    if (frame?.className.includes('is-loading') === false) {
      Reflect.set(globalThis, 'wasPainted', page !== undefined && painted.has(page));
      return;
    }
    // iframe の描画が止められている間は、その requestAnimationFrame も呼ばれない
    if (page?.querySelector('#storybook-root > *')) {
      page.defaultView?.requestAnimationFrame(() => {
        painted.add(page);
      });
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};

test('keeps the ground of the wait until the first story is painted', async ({ catalog, page }) => {
  await page.addInitScript(watchFirstPaint);
  await catalog.open('vanilla', 'path=/story/html-tip--default');
  const wasPainted = (): Promise<unknown> =>
    page.evaluate((): unknown => Reflect.get(globalThis, 'wasPainted'));
  await expect.poll(wasPainted).toBe(true);
});

test('starts the next visit with the canvas in its place and in its color', async ({
  catalog,
  page,
}) => {
  test.skip(catalog.mode === 'dev', 'the names of the files are those of a build');
  // 'vanilla' has no service worker: MSW's (in 'react') fetches the files itself, past the route below
  const docs = 'path=/docs/html-alert--docs';
  await catalog.open('vanilla', docs);
  const kept = (): Promise<string | null> =>
    page.evaluate(() => localStorage.getItem('soroe:firstCanvas'));
  await expect.poll(kept).toContain('/docs/html-alert--docs');
  const box = await page.locator(part('canvas')).first().boundingBox();
  const ground = await page
    .frameLocator('#storybook-preview-iframe')
    .locator('body')
    .evaluate((body) => getComputedStyle(body).backgroundColor);
  // The UI's script does not come: what is seen is the page as it starts
  await page.route(/\/assets\/manager-\w+\.js$/u, () => undefined);
  await page.goto(`${catalog.url('vanilla')}/?${docs}`, { waitUntil: 'commit' });
  const start = (): Promise<Record<string, string>> =>
    page.evaluate(() => {
      const { left, top, backgroundColor } = getComputedStyle(
        document.querySelector('#app') ?? document.body,
        '::after',
      );
      return { left, top, backgroundColor };
    });
  await expect
    .poll(start)
    .toEqual({ left: `${box?.x}px`, top: `${box?.y}px`, backgroundColor: ground });
});
