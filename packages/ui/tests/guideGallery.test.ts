/** A guide in a modal dialog that is outside the root of the app, as `createPortal` puts it, compiled for each framework. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { FRAMEWORKS } from '../build';
import { openPages, type Pages } from './openPages';

warmChrome();

let pages: Pages;
beforeAll(async () => {
  pages = await openPages();
});
afterAll(() => pages.close());

describe.each(FRAMEWORKS)('%s', (framework) => {
  const state = () => pages.read('#guide > output');
  const press = async (name: string): Promise<void> => {
    await pages.view.evaluate(
      `[...document.querySelectorAll('dialog:modal [data-guide] button')].find((b) => (b.ariaLabel ?? b.textContent) === '${name}').click()`,
    );
  };

  test('the buttons of the card work in a dialog outside the root', async () => {
    await pages.load(framework);
    await state();
    await pages.view.evaluate(`(() => {
      const dialog = document.createElement('dialog');
      dialog.innerHTML = '<input id="outside">';
      document.body.append(dialog);
      dialog.showModal();
      guideGallery.start();
    })()`);
    expect(await state()).toEqual({ step: 0, ended: '' });
    await press('Next');
    expect(await state()).toEqual({ step: 1, ended: '' });
    await press('Back');
    expect(await state()).toEqual({ step: 0, ended: '' });
    await press('Close');
    expect(await state()).toEqual({ step: 0, ended: 'closed' });

    await pages.view.evaluate('guideGallery.start()');
    await state();
    await press('Next');
    await state();
    await press('Done');
    expect(await state()).toEqual({ step: 1, ended: 'done' });
  });
});
