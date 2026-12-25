/** Saving a file (src/save.ts): its name, a link that is pressed, and an address that is given back. */
import { expect, spyOn, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { fileNameOf, saveBytes } from '../src/save';

setupDom();

test('the name is that of the app, of the file, of the address, or a plain one', () => {
  const picked = new File([], 'picked.xlsx');
  const cases: [string | boolean, unknown, string][] = [
    ['sales.xlsx', 'files/a.xlsx', 'sales.xlsx'],
    [true, picked, 'picked.xlsx'],
    [true, 'https://example.com/files/%E5%A3%B2%E4%B8%8A.xlsx?v=2#top', '売上.xlsx'],
    [true, new URL('https://example.com/a%ZZ.xlsx'), 'a%ZZ.xlsx'],
    [true, 'https://example.com/download/12', 'document.xlsx'],
    ['', new Uint8Array(), 'document.xlsx'],
  ];
  cases.forEach(([given, source, name]) => {
    expect(fileNameOf(given, source, 'xlsx')).toBe(name);
  });
});

test('the bytes are saved under the name, and their address is given back a while later', () => {
  const later: (() => void)[] = [];
  const timer = spyOn(globalThis, 'setTimeout').mockImplementation(((work: () => void) => {
    later.push(work);
    return 0;
  }) as never);
  const create = spyOn(URL, 'createObjectURL').mockReturnValue('blob:saved');
  const revoke = spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  const pressed: string[] = [];
  const click = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function clicked(
    this: HTMLAnchorElement,
  ) {
    pressed.push(`${this.download} ← ${this.href}`);
  });
  try {
    saveBytes(new Uint8Array([80, 75]), 'report.docx');
    expect(pressed).toEqual(['report.docx ← blob:saved']);
    expect(document.querySelectorAll('a')).toHaveLength(0);
    // Safari still reads the address right after the click
    expect(revoke).not.toHaveBeenCalled();
    later.forEach((work) => {
      work();
    });
    expect(revoke).toHaveBeenCalledWith('blob:saved');
  } finally {
    [timer, create, revoke, click].forEach((spy) => {
      spy.mockRestore();
    });
  }
});
