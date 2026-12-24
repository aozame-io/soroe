/** What axe does not see, on every story of the JSX components: a narrow window with larger text spacing. */
import { describe, expect, test } from 'bun:test';

import { catalogPage, PARTS } from './catalogPage';

const page = catalogPage();

describe.each(PARTS)('every story, part %d', (part) => {
  test('320px wide, with the text spacing of WCAG 1.4.12: nothing is cut off or pushed out', async () => {
    await page.view().cdp('Emulation.setDeviceMetricsOverride', {
      width: 320,
      height: 600,
      deviceScaleFactor: 1,
      mobile: false,
    });
    // Without animations: the corners of a turning spinner stick out of its line, and no text is cut off
    const look = (): Promise<string[]> =>
      page.view().evaluate<string[]>(`(() => {
        const style = document.createElement('style');
        style.textContent = '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; animation: none !important }';
        document.head.append(style);
        const root = document.querySelector('#storybook-root');
        const wrong = [...root.querySelectorAll('button, a, label, summary, th, p')]
          .filter((el) => el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).display !== 'inline')
          .map((el) => 'cut off: ' + el.localName + ' ' + el.textContent.trim());
        if (document.documentElement.scrollWidth > 320) wrong.push('wider than the window');
        style.remove();
        return wrong;
      })()`);
    const wrong = await page.onEach(part, 'Light', look);
    await page.view().cdp('Emulation.clearDeviceMetricsOverride');
    expect(wrong).toEqual([]);
  }, 60_000);
});
