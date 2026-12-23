/** TEMPORARY: what each reader says of summaries, radios and a short toast. Taken out before review. */
import { expect, test } from './heard';
import { srUrl } from './targets';

const box = (style: string, title: string): string =>
  `<details><summary style="${style}">${title}</summary><p>Text inside</p></details>`;
const bare = 'list-style:none';
const flex = 'display:flex;list-style:none';
const radios = (a: string, b: string): string =>
  `<fieldset><legend>Size</legend><label><input type="radio" name="s" checked> ${a}</label><label><input type="radio" name="s"> ${b}</label></fieldset>`;

const PAGES: Record<string, [string, string]> = {
  'summary, marker, text': [box('', 'Question'), 'Enter'],
  'summary, marker, h3': [box('', '<h3>Question</h3>'), 'Enter'],
  'summary, no marker, text': [box(bare, 'Question'), 'Enter'],
  'summary, flex, text': [box(flex, 'Question'), 'Enter'],
  'summary, flex, h3': [box(flex, '<h3>Question</h3>'), 'Enter'],
  'summary, flex, h3, Space': [box(flex, '<h3>Question</h3>'), 'Space'],
  'radio, letters': [radios('S', 'M'), 'ArrowDown'],
  'radio, words': [radios('Small', 'Medium'), 'ArrowDown'],
};

for (const [name, [html, key]] of Object.entries(PAGES)) {
  test(`probe: ${name}`, async ({ page, screenReader, heard }) => {
    await page.goto(`${srUrl('ui')}/iframe.html?id=components-switch--on&embed=true`);
    await page.evaluate((inner) => {
      document.body.innerHTML = `<div style="height:200vh"></div><button>Start</button>${inner}`;
    }, html);
    await screenReader.navigateToWebContent();
    await heard.keyTo(page.locator('summary, input').first());
    await screenReader.press(key);
    await heard.wait(2000);
    console.error('open:', await page.locator('details[open]').count());
  });
}

for (const id of ['components-choice--one', 'components-accordion--default']) {
  test(`probe: ${id}`, async ({ page, screenReader, heard }) => {
    await page.goto(`${srUrl('ui')}/iframe.html?id=${id}&embed=true`);
    const first = page.locator('summary, input').first();
    await expect(first).toBeVisible();
    await page.evaluate(() => {
      const space = document.createElement('div');
      space.style.height = '200vh';
      const start = document.createElement('button');
      start.textContent = 'Start';
      document.body.prepend(space, start);
    });
    await screenReader.navigateToWebContent();
    await heard.keyTo(first);
    await screenReader.press(id.includes('choice') ? 'ArrowDown' : 'Space');
    await heard.wait(2000);
    console.error('open:', await page.locator('details[open]').count());
  });
}

test('probe: a short toast', async ({ page, screenReader, heard }) => {
  await page.goto(`${srUrl('ui')}/iframe.html?id=examples-manage-a-team--default`);
  await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible();
  await screenReader.navigateToWebContent();
  await heard.keyTo(page.getByLabel('Actions for Aoi Tanaka').first());
  await screenReader.press('Enter');
  await heard.keyTo(page.getByRole('menuitem', { name: 'Copy the name' }), 'ArrowDown');
  await screenReader.press('Enter');
  await heard.wait(3000);
});
