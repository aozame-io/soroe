/** The File menu: what it opens and downloads. */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { readDiagram } from '../src/file/open';
import { readDrawio } from '../src/file/read';
import { newDiagram, type Diagram } from '../src/model';
import { clear, click, open, textsOf, thingsOf } from './editorStage';
import { cells, fileOf, PAIR } from './samples';

setupDom();
let pair: Diagram;
let saved: Map<string, string>;
beforeAll(async () => {
  pair = await readDrawio(fileOf(cells(PAIR)));
});
afterEach(clear);

const keep = async (name: string, file: Blob | undefined): Promise<void> => {
  saved.set(name, (await file?.text()) ?? '');
};
/** Catches the files that are handed to the reader. */
const catchFiles = (): void => {
  saved = new Map();
  const urls = new Map<string, Blob>();
  URL.createObjectURL = (blob: Blob) => {
    const url = `blob:${String(urls.size)}`;
    urls.set(url, blob);
    return url;
  };
  HTMLAnchorElement.prototype.click = function save(this: HTMLAnchorElement) {
    void keep(this.download, urls.get(this.getAttribute('href') ?? ''));
  };
};
const menu = async (name: string, item: string): Promise<void> => {
  await click(name);
  const found = all('button, [role="menuitem"]').find((el) => el.textContent.trim() === item);
  if (found === undefined) throw new Error(`no item ${item}`);
  found.click();
  await flush();
};

test('downloads the drawing and the picture of the page', async () => {
  catchFiles();
  await open({ diagram: pair, name: 'plan' });
  await menu('File', 'Download .drawio');
  await menu('File', 'Download SVG');
  await menu('File', 'Download .soroe');
  await menu('File', 'Download SVG that can be edited (.drawio.svg)');
  await waitFor(() => saved.size === 4);
  const again = await Promise.all(
    ['plan.soroe', 'plan.drawio.svg'].map((name) => readDiagram(saved.get(name) ?? '')),
  );
  for (const drawing of again) expect(textsOf(drawing)).toEqual(['One', 'Two', 'goes']);
  const back = await readDrawio(saved.get('plan.drawio') ?? '');
  expect(textsOf(back)).toEqual(['One', 'Two', 'goes']);
  expect(saved.get('plan.svg')).toStartWith('<svg');
  // There is no canvas here to make a picture on
  await menu('File', 'Download PNG');
  await waitFor(() => all('[role="alert"]').length > 0);
  expect(one('[role="alert"]').textContent).toStartWith('The picture could not be made');
});
test('the form that a drawing came in is the first in the menu', async () => {
  const items = (): string[] =>
    all('[role="menuitem"]')
      .map((el) => el.textContent.trim())
      .filter((title) => title.startsWith('Download .'));
  await open({ diagram: pair });
  await click('File');
  expect(items()).toEqual(['Download .drawio', 'Download .soroe']);
  clear();
  await open({ defaultDiagram: newDiagram('One') });
  await click('File');
  expect(items()).toEqual(['Download .soroe', 'Download .drawio']);
});
test('an app with a way of its own to open files is asked', async () => {
  let asked = 0;
  await open({
    diagram: pair,
    onOpen: () => {
      asked += 1;
    },
  });
  await menu('File', 'Open…');
  expect(asked).toBe(1);
});
test('opens a file, and says so when it is none', async () => {
  const editor = await open({ diagram: pair });
  const input = one('input[type="file"]');
  const choose = async (text: string): Promise<void> => {
    Object.defineProperty(input, 'files', {
      value: [new File([text], 'a.drawio')],
      configurable: true,
    });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
  };
  await choose('hello');
  expect(one('[role="alert"]').textContent).toStartWith('This file could not be opened');
  expect(editor.edits()).toBe(0);
  await choose('{"type":"soroe-diagram","version":99}');
  expect(one('[role="alert"]').textContent).toStartWith('This file was made by a later version');
  await choose(fileOf(cells('')));
  expect(all('[role="alert"]')).toEqual([]);
  expect(thingsOf(editor.now())).toEqual([]);
});
