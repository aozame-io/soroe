/** What comes and goes, in a real browser: how it looks half-way is not checked, only what a user could trip over. */
import { expect, test } from 'bun:test';

import { catalogPage } from './catalogPage';

const page = catalogPage();

/** Draws a story, and runs `look` in the page with `rest`, which waits until nothing moves. */
async function on<T>(id: string, look: string): Promise<T> {
  return page.view().evaluate<T>(`(async () => {
    await globalThis.__SOROE__.test(${JSON.stringify(id)}, { theme: 'Light' });
    const rest = async () => {
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      await Promise.allSettled(document.getAnimations().map((one) => one.finished));
    };
    const { opacity, translate } = {
      opacity: (el) => Number(getComputedStyle(el).opacity),
      translate: (el) => getComputedStyle(el).translate,
    };
    ${look}
  })()`);
}

const DIALOG = `
  const button = document.querySelector('[commandfor="delete"], [command="show-modal"]');
  const dialog = document.querySelector('dialog');
  button.click();
`;

test('a dialog fades in, and on its way out the page can be used again', async () => {
  const seen = await on<Record<string, unknown>>(
    'components-dialog--default',
    `${DIALOG}
    const first = opacity(dialog);
    await rest();
    const open = [opacity(dialog), translate(dialog)];
    const box = dialog.getBoundingClientRect();
    dialog.close();
    const going = getComputedStyle(dialog).display;
    const { left, top } = button.getBoundingClientRect();
    const under = document.elementFromPoint(left + 2, top + 2) === button;
    const stays = Math.abs(dialog.getBoundingClientRect().left - box.left) < 1;
    await rest();
    return { first: first < 0.5 && first > 0, open, going, under, stays, gone: getComputedStyle(dialog).display };`,
  );
  expect(seen).toEqual({
    first: true,
    open: [1, 'none'],
    going: 'block',
    under: true,
    stays: true,
    gone: 'none',
  });
});

test('for those who asked for less motion, it is there and gone at once', async () => {
  await page.media({ 'prefers-reduced-motion': 'reduce' });
  try {
    const seen = await on(
      'components-dialog--default',
      `${DIALOG}
      const open = [opacity(dialog), translate(dialog), document.getAnimations().length];
      dialog.close();
      return [...open, getComputedStyle(dialog).display];`,
    );
    expect(seen).toEqual([1, 'none', 0, 'none']);
  } finally {
    await page.media({});
  }
});

test('a menu comes in when it is opened, and not while it is still closed', async () => {
  const seen = await on(
    'components-toolbar--menu',
    `const details = document.querySelector('details');
    const list = details.querySelector('[role="group"]');
    const moving = () => list.getAnimations().length;
    const closed = moving();
    details.open = false;
    await rest();
    details.querySelector('summary').click();
    await new Promise((done) => requestAnimationFrame(done));
    const opens = moving() > 0;
    await rest();
    return { closed, opens, open: [opacity(list), translate(list)] };`,
  );
  expect(seen).toEqual({ closed: 0, opens: true, open: [1, 'none'] });
});

test('what is folded opens to its full height, and then cuts nothing off', async () => {
  const seen = await on<{ half: boolean; overflow: string }>(
    'components-accordion--default',
    `const details = [...document.querySelectorAll('details')].find((one) => !one.open);
    const closed = details.offsetHeight;
    details.open = true;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const half = details.offsetHeight;
    await new Promise((done) => setTimeout(done, 500));
    const full = details.offsetHeight;
    return {
      half: closed <= half && half < full,
      overflow: getComputedStyle(details, '::details-content').overflow,
    };`,
  );
  expect(seen).toEqual({ half: true, overflow: 'visible' });
});
