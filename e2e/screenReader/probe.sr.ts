/** TEMPORARY: what each reader says of summaries, radios and a short toast. Taken out before review. */
import { test } from './heard';
import { srUrl } from './targets';

const box = (style: string, title: string): string =>
  `<details><summary style="${style}">${title}</summary><p>Text inside</p></details>`;
const bare = 'list-style:none';
const flex = 'display:flex;list-style:none';

const synced = (style: string, title: string): string =>
  `<details ontoggle="this.firstElementChild.setAttribute('aria-expanded', String(this.open))"><summary aria-expanded="false" style="${style}">${title}</summary><p>Text inside</p></details>`;

const PAGES: Record<string, [string, string]> = {
  'summary, marker, text': [box('', 'Question'), 'Enter'],
  'summary, marker, h3': [box('', '<h3>Question</h3>'), 'Enter'],
  'summary, no marker, text': [box(bare, 'Question'), 'Enter'],
  'summary, flex, text': [box(flex, 'Question'), 'Enter'],
  'summary, flex, h3': [box(flex, '<h3>Question</h3>'), 'Enter'],
  'summary, flex, h3, Space': [box(flex, '<h3>Question</h3>'), 'Space'],
  'summary, flex, text, aria-expanded': [synced(flex, 'Question'), 'Enter'],
  'summary, flex, h3, aria-expanded': [synced(flex, '<h3>Question</h3>'), 'Enter'],
  'button, aria-expanded': [
    `<button aria-expanded="false" onclick="this.setAttribute('aria-expanded','true')">Question</button><summary hidden></summary>`,
    'Enter',
  ],
};

for (const [name, [html, key]] of Object.entries(PAGES)) {
  test(`probe: ${name}`, async ({ page, screenReader, heard }) => {
    await page.goto(`${srUrl('ui')}/iframe.html?id=components-switch--on&embed=true`);
    await page.evaluate((inner) => {
      document.body.innerHTML = `<div style="height:200vh"></div><button>Start</button><button>Next</button>${inner}`;
    }, html);
    await screenReader.navigateToWebContent();
    await heard.keyTo(page.locator('details summary, [aria-expanded]').first());
    await screenReader.press(key);
    await heard.wait(2000);
    console.error('open:', await page.locator('details[open], button[aria-expanded=true]').count());
  });
}
