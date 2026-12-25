/** Saving bytes as a file (src/save.ts): a link that is pressed, and an address that is given back. */
import { expect, spyOn, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { saveBytes } from '../src/save';

setupDom();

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
    saveBytes(new Uint8Array([37, 80, 68, 70]), 'report.pdf', document);
    expect(pressed).toEqual(['report.pdf ← blob:saved']);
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
