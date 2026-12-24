/** Pictures: chosen from the device, pasted, and let go over the drawing. */
import { afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { newDiagram, type Diagram } from '../src/model';
import { canvas, clear, click, open, onScreen, thingsOf } from './editorStage';
import { cells, fileOf, vertex } from './samples';

setupDom();
const image = (name: string, type = 'image/png'): File => new File(['dots'], name, { type });
/** `dots` in base64. */
const DOTS = 'data:image/png;base64,ZG90cw==';

// happy-dom has no pictures: they are 800 × 400 here, and one is broken
beforeAll(() => {
  Object.defineProperties(HTMLImageElement.prototype, {
    naturalWidth: { value: 800, configurable: true },
    naturalHeight: { value: 400, configurable: true },
    decode: { value: () => Promise.resolve(), configurable: true, writable: true },
  });
});
afterEach(clear);

const withFiles = (name: string, key: string, files: File[], more: object = {}): Event => {
  const event = new Event(name, { bubbles: true, cancelable: true });
  const data = { files, types: ['Files'], getData: () => '', ...more };
  Object.defineProperty(event, key, { value: data });
  return event;
};
const over = (name: string, files: File[], x: number, y: number): Event => {
  const [clientX, clientY] = onScreen(x, y);
  return Object.assign(withFiles(name, 'dataTransfer', files), { clientX, clientY });
};
const pictures = (diagram: Diagram): (string | undefined)[] =>
  thingsOf(diagram).flatMap((thing) => (thing.kind === 'shape' ? [thing.image] : []));

describe('pictures', () => {
  test('one from the device goes to the middle, not larger than 400, and into the file', async () => {
    const editor = await open({ diagram: newDiagram() });
    const field = one('aside input[type="file"][multiple]');
    const asked = spyOn(field, 'click');
    await click('Picture from a file');
    expect(asked).toHaveBeenCalledTimes(1);
    Object.defineProperty(field, 'files', { value: [image('a.png')], configurable: true });
    field.dispatchEvent(new Event('change', { bubbles: true }));
    await waitFor(() => editor.edits() === 1);
    expect(thingsOf(editor.now())).toMatchObject([
      { shape: 'image', image: DOTS, box: { width: 400, height: 200 } },
    ]);
    const again = await readDrawio(writeDrawio(editor.now()));
    expect(pictures(again)).toEqual([DOTS]);
    await waitFor(() => all(`[data-thing] image[href="${DOTS}"]`).length === 1);
  });
  test('several that are let go lie there side by side, in the container under them', async () => {
    const lane = vertex('lane', '', 'swimlane;', 'x="0" y="0" width="600" height="400"');
    const editor = await open({ diagram: await readDrawio(fileOf(cells(lane))) });
    const files = [image('a.png'), image('b.png')];
    const hold = over('dragover', files, 300, 200);
    canvas().dispatchEvent(hold);
    await flush();
    expect(hold.defaultPrevented).toBe(true);
    expect(all('[data-part="target"]')).toHaveLength(1);
    canvas().dispatchEvent(over('drop', files, 300, 200));
    await waitFor(() => editor.edits() === 1);
    const [, first, second] = thingsOf(editor.now());
    expect(first).toMatchObject({ parent: 'lane', box: { x: 90, y: 90 } });
    expect(second).toMatchObject({ parent: 'lane', box: { x: 110, y: 110 } });
    await waitFor(() => all('[data-part="target"]').length === 0);
  });
  test('files that leave again are forgotten', async () => {
    const lane = vertex('lane', '', 'swimlane;', 'x="0" y="0" width="600" height="400"');
    const editor = await open({ diagram: await readDrawio(fileOf(cells(lane))) });
    canvas().dispatchEvent(over('dragover', [image('a.png')], 300, 200));
    await waitFor(() => all('[data-part="target"]').length === 1);
    canvas().dispatchEvent(new Event('dragleave'));
    await waitFor(() => all('[data-part="target"]').length === 0);
    expect(editor.edits()).toBe(0);
  });
  test('a pasted one is taken, but a text that was copied with it comes first', async () => {
    const editor = await open({ diagram: newDiagram() });
    canvas().focus();
    document.dispatchEvent(withFiles('paste', 'clipboardData', [image('a.png')]));
    await waitFor(() => editor.edits() === 1);
    expect(pictures(editor.now())).toEqual([DOTS]);
    const both = { getData: () => 'a table' };
    document.dispatchEvent(withFiles('paste', 'clipboardData', [image('a.png')], both));
    await waitFor(() => editor.edits() === 2);
    expect(thingsOf(editor.now()).at(-1)).toMatchObject({ text: [{ text: 'a table' }] });
  });
  test('it says so when there is no picture among the files', async () => {
    const editor = await open({ diagram: newDiagram() });
    canvas().dispatchEvent(over('drop', [image('a.pdf', 'application/pdf')], 0, 0));
    await waitFor(() => all('[role="alert"]').length === 1);
    expect(one('[role="alert"]').textContent).toContain('no picture');
    expect(editor.edits()).toBe(0);
  });
  test('one that the browser cannot show is none', async () => {
    const decoding = spyOn(HTMLImageElement.prototype, 'decode').mockRejectedValue(
      new Error('broken'),
    );
    await open({ diagram: newDiagram() });
    canvas().dispatchEvent(over('drop', [image('a.png')], 0, 0));
    await waitFor(() => all('[role="alert"]').length === 1);
    decoding.mockRestore();
  });
  test('a drawing that is only read takes none', async () => {
    const editor = await open({ diagram: newDiagram(), readOnly: true });
    const drop = over('drop', [image('a.png')], 0, 0);
    canvas().dispatchEvent(drop);
    await flush();
    expect([drop.defaultPrevented, editor.edits()]).toEqual([false, 0]);
  });
});
