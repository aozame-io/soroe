/** The drawings to begin with, and the window that puts one on the page. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { drawSvg } from '../src/draw/svg';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { plain, type Thing } from '../src/model';
import { familyOf, placeOf } from '../src/shapes/place';
import type { Language } from '../src/templates/template';
import { drawnAlone, nameOf, TEMPLATES } from '../src/templates/templates';
import { clear, click, open, thingsOf } from './editorStage';
import { cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);
const LANGUAGES: readonly Language[] = ['en', 'ja', 'zh'];
const cases = TEMPLATES.flatMap((template) =>
  LANGUAGES.map((language) => ({ name: nameOf(template, language), template, language })),
);

describe('each template', () => {
  test('has a name of its own in every language, and as many words', () => {
    for (const language of LANGUAGES)
      expect(new Set(TEMPLATES.map((one_) => nameOf(one_, language))).size).toBe(TEMPLATES.length);
    for (const { words } of TEMPLATES)
      expect([words.ja.length, words.zh.length]).toEqual([words.en.length, words.en.length]);
  });
  test.each(cases)('$language: $name', async ({ template, language }) => {
    const diagram = drawnAlone(template, language);
    const things = thingsOf(diagram);
    const said = things.map((thing) => plain(thing.text));
    // Every word stands somewhere, and no place for one was left over
    for (const word of template.words[language].slice(1))
      expect(said.some((text) => text.includes(word))).toBe(true);
    expect(said.join(' ')).not.toMatch(/\$\d/u);
    expect(drawSvg(diagram)).not.toContain('NaN');
    // What stands side by side does not lie on each other
    const family = familyOf(diagram.pages[0]?.things ?? []);
    const seen = things.flatMap((thing: Thing) =>
      thing.kind === 'shape' && family.byId.get(thing.parent ?? '')?.kind !== 'line'
        ? [
            {
              id: thing.id,
              parent: thing.parent,
              box: placeOf(family, thing).box,
              text: thing.text,
            },
          ]
        : [],
    );
    const pairs = seen.flatMap((a, i) => seen.slice(i + 1).map((b) => [a, b] as const));
    const isOn = pairs.filter(
      ([{ box: a, ...first }, { box: b, ...second }]) =>
        first.parent === second.parent &&
        plain(first.text) !== '' &&
        plain(second.text) !== '' &&
        a.x + 1 < b.x + b.width &&
        b.x + 1 < a.x + a.width &&
        a.y + 1 < b.y + b.height &&
        b.y + 1 < a.y + a.height,
    );
    expect(isOn.map(([a, b]) => [plain(a.text), plain(b.text)])).toEqual([]);
    const again = await readDrawio(writeDrawio(diagram));
    // Two spaces beside each other come back as one that does not break and one that does
    const texts = thingsOf(again).map((thing) => plain(thing.text).replaceAll('\u00A0', ' '));
    expect(texts).toEqual(said);
  });
});

describe('the window', () => {
  const windowOf = (): HTMLDialogElement => {
    const dialog = all('dialog').find((el) => el.textContent.includes('Insert a template'));
    if (!(dialog instanceof HTMLDialogElement)) throw new TypeError('no dialog');
    return dialog;
  };
  const show = async (): Promise<HTMLDialogElement> => {
    const dialog = windowOf();
    const item = one(`[commandfor="${dialog.id}"]`);
    if (!(item instanceof HTMLElement)) throw new TypeError('no item');
    item.click();
    dialog.showModal();
    await flush();
    return dialog;
  };
  test('draws the pictures when it is opened, and puts one on the page as one step', async () => {
    const editor = await open();
    expect(windowOf().querySelectorAll('img')).toHaveLength(0);
    const dialog = await show();
    expect(dialog.querySelectorAll('img')).toHaveLength(TEMPLATES.length);
    expect(Array.from(dialog.querySelectorAll('h3'), (el) => el.textContent)).toEqual([
      'Flows',
      'Software',
      'Ideas and plans',
    ]);
    await click('Mind map');
    expect(dialog.open).toBe(false);
    expect(editor.edits()).toBe(1);
    expect(thingsOf(editor.now()).some((thing) => plain(thing.text) === 'Idea')).toBe(true);
    await click('Undo');
    expect(thingsOf(editor.now())).toEqual([]);
  });
  test('has those of the app first', async () => {
    const drawing = fileOf(
      cells(vertex('v', 'Our logo', '', 'x="0" y="0" width="90" height="40"')),
    );
    const editor = await open({
      templates: [
        { name: 'Letter', drawing },
        { name: 'Broken', drawing: 'nothing' },
      ],
    });
    const dialog = await show();
    await flush();
    expect(dialog.querySelector('h3')?.textContent).toBe('From this app');
    const broken = all('dialog button').find((el) => el.textContent.trim() === 'Broken');
    expect(broken?.hasAttribute('disabled')).toBe(true);
    await click('Letter');
    expect(thingsOf(editor.now()).map((thing) => plain(thing.text))).toEqual(['Our logo']);
  });
  test('has its words in the language of the page', async () => {
    await open({ locale: 'ja-JP' });
    const dialog = all('dialog').find((el) => el.textContent.includes('ひな形から作る'));
    expect(dialog).toBeDefined();
  });
  test('is not there to look at only', async () => {
    await open({ readOnly: true });
    expect(all('dialog')).toHaveLength(0);
  });
});
