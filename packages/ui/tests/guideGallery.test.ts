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
    expect(await state()).toEqual({ step: 0, ended: '', drafts: [] });
    await press('Next');
    expect(await state()).toEqual({ step: 1, ended: '', drafts: [] });
    await press('Back');
    expect(await state()).toEqual({ step: 0, ended: '', drafts: [] });
    await press('Close');
    expect(await state()).toEqual({ step: 0, ended: 'closed', drafts: [] });

    await pages.view.evaluate('guideGallery.start()');
    await state();
    await press('Next');
    await state();
    await press('Done');
    expect(await state()).toEqual({ step: 1, ended: 'done', drafts: [] });
  });

  test('a guide is made in a dialog outside the root, and the press that chooses does nothing else', async () => {
    const { view } = pages;
    await pages.load(framework);
    await state();
    await view.evaluate(`(() => {
      const dialog = document.createElement('dialog');
      dialog.innerHTML = '<button id="send" onclick="this.dataset.pressed = 1">Send it</button>';
      document.body.append(dialog);
      dialog.showModal();
      guideGallery.edit();
    })()`);
    await state();
    await view.click('dialog [data-guide-does="add"]');
    await state();
    await view.click('#send');
    await state();
    expect(
      await view.evaluate('document.querySelector("#send").dataset.pressed ?? null'),
    ).toBeNull();
    // The title is selected, so typing replaces it
    await view.type('Off you go');
    const step = { title: 'Off you go', target: '#send', action: 'press' };
    expect(await state()).toMatchObject({ drafts: [step] });
    await view.click('dialog [name="text"]');
    await view.type('It goes out at once');
    expect(await state()).toMatchObject({ drafts: [{ ...step, text: 'It goes out at once' }] });
    expect(await view.evaluate('document.querySelector("dialog [name=text]").value')).toBe(
      'It goes out at once',
    );
    await view.click('dialog [data-guide-does="close"]');
    await state();
    expect(await view.evaluate('document.querySelector("[data-guide]")')).toBeNull();
  });
});
