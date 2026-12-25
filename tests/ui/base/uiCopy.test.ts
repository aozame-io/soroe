/** Copying pictures, and what shows when nothing was copied. Copying a text is in uiData.test.ts. */
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';

import type { CopyContent, CopyState } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

type Item = Record<string, Blob | Promise<Blob>>;
/** What was written, each picture and text as the browser would wait for it. */
let written: Record<string, string>[] = [];
class StandInItem {
  readonly parts: Item;
  constructor(parts: Item) {
    this.parts = parts;
  }
}
const write = async ([item]: StandInItem[]): Promise<void> => {
  const parts = Object.entries(item?.parts ?? {}).map(async ([type, part]) => {
    const blob = await part;
    return [type, `${blob.type}:${await blob.text()}`] as const;
  });
  written.push(Object.fromEntries(await Promise.all(parts)));
};
const clipboard = (value: unknown): void => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
};
const named = (name: string): Error => Object.assign(new Error(name), { name });

beforeEach(() => {
  written = [];
  clipboard({ write, writeText: () => Promise.resolve() });
  Object.assign(globalThis, { ClipboardItem: StandInItem });
});
afterEach(() => {
  clear();
  Reflect.deleteProperty(globalThis, 'ClipboardItem');
});

const png = new Blob(['pixels'], { type: 'image/png' });
async function press(): Promise<void> {
  one('button').click();
  await flush(60);
}
const alerts = (): (string | null)[] => all('[role="alert"]').map((el) => el.textContent);

describe('a picture', () => {
  test('a PNG is copied as it is, and the app is told', async () => {
    const onCopy = mock(() => undefined);
    draw(ui.CopyButton, { image: png, onCopy });
    await press();
    expect(written).toEqual([{ 'image/png': 'image/png:pixels' }]);
    expect(one('[role="status"]').textContent).toBe('Copied');
    expect(onCopy).toHaveBeenCalledTimes(1);
  });
  test('with a text, both are there for the place it is pasted into', async () => {
    draw(ui.CopyButton, { image: png, text: 'Green hills' });
    await press();
    expect(Object.keys(written[0] ?? {})).toEqual(['text/plain', 'image/png']);
    expect(written[0]?.['text/plain']).toEndWith(':Green hills');
  });
  test('the browser is asked in the press itself, before the picture is made', async () => {
    let give: (blob: Blob) => void = () => undefined;
    const asked = mock(write);
    clipboard({ write: asked, writeText: () => Promise.resolve() });
    draw(ui.CopyButton, {
      image: () =>
        new Promise<Blob>((resolve) => {
          give = resolve;
        }),
    });
    one('button').click();
    expect(asked).toHaveBeenCalledTimes(1);
    await flush(60);
    expect(one('button').getAttribute('aria-busy')).toBe('true');
    give(png);
    await flush(60);
    expect(one('button').getAttribute('aria-busy')).toBeNull();
    expect(one('[role="status"]').textContent).toBe('Copied');
  });
  test('a text can be made only when the button is pressed, and one that fails is a failure', async () => {
    const make = mock(() => 'late');
    draw(ui.CopyButton, { image: png, text: make });
    expect(make).not.toHaveBeenCalled();
    await press();
    expect(written[0]?.['text/plain']).toEndWith(':late');
    make.mockImplementation(() => {
      throw new Error('no text');
    });
    await press();
    expect(alerts()).toEqual(['It could not be copied. Try again.']);
  });
  test('any other format is drawn and written as a PNG, and one that is too large to write fails', async () => {
    class Loaded extends EventTarget {
      naturalWidth = 64;
      naturalHeight = 32;
      set src(address: string) {
        if (address !== '') setTimeout(() => void this.dispatchEvent(new Event('load')), 0);
      }
    }
    const [realImage, canvas] = [globalThis.Image, HTMLCanvasElement.prototype];
    Object.assign(globalThis, { Image: Loaded });
    const context = spyOn(canvas, 'getContext');
    context.mockReturnValue({ drawImage: () => undefined } as unknown as null);
    const toBlob = spyOn(canvas, 'toBlob');
    toBlob.mockImplementation((done, type) => done(new Blob(['drawn'], { type: type ?? '' })));
    try {
      draw(ui.CopyButton, { image: '/photo.jpg' });
      await press();
      expect(written).toEqual([{ 'image/png': 'image/png:drawn' }]);
      toBlob.mockImplementation((done) => done(null));
      await press();
      expect(alerts()).toEqual(['It could not be copied. Try again.']);
    } finally {
      Object.assign(globalThis, { Image: realImage });
      context.mockRestore();
      toBlob.mockRestore();
    }
  });
  test('one that cannot be made is a failure, also where the browser calls it not allowed', async () => {
    const onError = mock<(error: unknown, reason: string) => void>(() => undefined);
    clipboard({
      writeText: () => Promise.resolve(),
      write: async ([item]: StandInItem[]) => {
        try {
          await item?.parts['image/png'];
        } catch {
          throw named('NotAllowedError');
        }
      },
    });
    const broken = new Error('no picture');
    draw(ui.CopyButton, { image: () => Promise.reject(broken), onError });
    await press();
    expect(onError.mock.calls).toEqual([[broken, 'failed']]);
    expect(alerts()).toEqual(['It could not be copied. Try again.']);
  });
});

describe('when nothing was copied', () => {
  test('a refusal says so, and goes when the next try works', async () => {
    let isAllowed = false;
    const writeText = async (): Promise<void> => {
      if (!isAllowed) throw named('NotAllowedError');
    };
    clipboard({ writeText });
    draw(ui.CopyButton, { text: 'x' });
    await press();
    expect(alerts()).toEqual(['The browser did not allow copying. Try again, or copy it by hand.']);
    isAllowed = true;
    await press();
    expect(alerts()).toEqual([]);
  });
  test('a clipboard that says yes before the picture is there is not believed', async () => {
    clipboard({ writeText: () => Promise.resolve(), write: () => Promise.resolve() });
    draw(ui.CopyButton, { image: () => Promise.reject(new Error('no picture')) });
    await press();
    expect(alerts()).toEqual(['It could not be copied. Try again.']);
  });
  test('a browser that refuses at once leaves no failure of the picture behind', async () => {
    const left = mock(() => undefined);
    process.on('unhandledRejection', left);
    clipboard({
      writeText: () => Promise.resolve(),
      write: () => Promise.reject(named('NotAllowedError')),
    });
    draw(ui.CopyButton, {
      image: async () => {
        await Bun.sleep(5);
        throw new Error('no picture');
      },
    });
    await press();
    process.off('unhandledRejection', left);
    expect(left).not.toHaveBeenCalled();
    expect(alerts()[0]).toStartWith('The browser did not allow copying.');
  });
  test('a page without https has no clipboard, and some browsers take no pictures', async () => {
    clipboard(undefined);
    draw(ui.CopyButton, { text: 'x', errors: { unsupported: 'Select it.' } });
    await press();
    expect(alerts()).toEqual(['Select it.']);
    clear();
    clipboard({ writeText: () => Promise.resolve() });
    Reflect.deleteProperty(globalThis, 'ClipboardItem');
    draw(ui.CopyButton, { image: png });
    await press();
    expect(alerts()[0]).toStartWith('This browser cannot copy it here.');
  });
});

describe('copying as state', () => {
  const own = (): (() => CopyState) => {
    let state: CopyState | undefined;
    draw(function Own() {
      state = ui.useCopy();
      return null;
    }, {});
    return () => {
      if (state === undefined) throw new Error('not drawn');
      return state;
    };
  };
  test('only the last of two presses is told about', async () => {
    const answers: (() => void)[] = [];
    clipboard({
      writeText: (text: string) =>
        new Promise<void>((resolve, reject) => {
          answers.push(text === 'first' ? () => reject(named('Other')) : resolve);
        }),
    });
    const now = own();
    now().copy('first');
    const second: CopyContent = { text: 'second' };
    now().copy(second);
    answers[1]?.();
    await flush(60);
    answers[0]?.();
    await flush(60);
    expect([now().state, now().error]).toEqual(['copied', undefined]);
  });
});
