/** Setting an avatar: a file is chosen, dropped or pasted, cut in a dialog, and handed to the app, which may fail. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';
import { fakePictures, type FakePictures } from './fakePictures';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
type Props = Parameters<typeof ui.AvatarUpload>[0];

let fakes: FakePictures;
let photo: File;
beforeEach(() => {
  fakes = fakePictures();
  photo = fakes.file('me.jpg', 'image/jpeg', 800, 600);
});
afterEach(async () => {
  clear();
  // The frame is measured again a moment after it is drawn. What that draw leaves waiting has to run
  // before happy-dom takes its timers away, or the effects of the next file never start
  await flush(60);
  fakes.restore();
});

const show = async (props: Partial<Props> = {}): Promise<Props> => {
  const given = {
    name: 'Aiko Tanaka',
    onSave: mock<(picture: Blob) => Promise<void>>(async () => undefined),
    ...props,
  };
  draw(ui.AvatarUpload, given);
  await flush(60);
  return given;
};
const button = (text: string): HTMLButtonElement => {
  const found = all('button').find((el) => el.textContent === text);
  if (found === undefined) throw new Error(`no button ${text}`);
  return found as HTMLButtonElement;
};
const texts = (): string[] => all('button').map((el) => el.textContent);
const dialog = (): HTMLDialogElement => one('dialog') as HTMLDialogElement;
const alerts = (): string[] => all('[role="alert"]').map((el) => el.textContent);
const said = (): string => all('[role="status"]').at(-1)?.textContent ?? '';
const picture = (): string | null =>
  all('[role="group"] > span > img')[0]?.getAttribute('src') ?? null;
/** As the window of the browser does after a file was picked. */
const choose = async (file: File): Promise<void> => {
  const input = one('input[type="file"]') as HTMLInputElement;
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await flush(60);
};
const press = async (text: string): Promise<void> => {
  button(text).click();
  await flush(60);
};

describe('what is there', () => {
  test('without a picture, the first letters of the name and a button to choose one', async () => {
    await show({ hint: 'PNG or JPEG' });
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Aiko Tanaka');
    expect(one('.soroe-avatar').textContent).toBe('AT');
    expect(one('.soroe-avatar').className).toContain('is-xl');
    expect(texts().slice(0, 1)).toEqual(['Choose a picture']);
    expect(one('.soroe-hint').textContent).toBe('PNG or JPEG');
    expect(dialog().open).toBe(false);
  });
  test('with one, buttons to change it and, where the app can, to remove it', async () => {
    await show({ src: '/aiko.png', onRemove: () => undefined, square: true });
    expect(picture()).toBe('/aiko.png');
    expect(one('.soroe-avatar').className).toContain('is-square');
    expect(texts().slice(0, 2)).toEqual(['Change picture', 'Remove picture']);
    // No camera in this browser, and none was asked for
    expect(texts()).not.toContain('Take a photo');
  });
  test('the button opens the window of the browser in which a file is chosen', async () => {
    await show({ accept: 'image/png' });
    const input = one('input[type="file"]') as HTMLInputElement;
    const opened = mock(() => undefined);
    input.click = opened;
    expect(input.getAttribute('accept')).toBe('image/png');
    button('Choose a picture').click();
    expect(opened).toHaveBeenCalledTimes(1);
  });
});

describe('a file that is chosen', () => {
  test('is cut in a dialog, and the app gets a small square in the first format the browser writes', async () => {
    const { onSave } = await show({ src: '/old.png' });
    await choose(photo);
    expect(dialog().open).toBe(true);
    expect(one('dialog h2').textContent).toBe('Adjust the picture');
    expect(all('dialog .soroe-ring')).toHaveLength(1);
    await press('Save');
    expect(fakes.writes).toEqual([
      { type: 'image/webp', quality: undefined, width: 512, height: 512 },
    ]);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect((onSave as ReturnType<typeof mock>).mock.calls[0]?.[0]).toBeInstanceOf(Blob);
    expect(dialog().open).toBe(false);
    expect(said()).toBe('Picture saved');
    // Shown at once, from the file that was made here
    const made = fakes.made.at(-1) ?? '';
    expect(picture()).toBe(made);
    // The app gives the address the picture now has: the one made here is given back
    await show({ src: '/new.png', onSave });
    expect(picture()).toBe('/new.png');
    // An effect after the draw, and another after the draw that follows from it
    await flush(60);
    expect(fakes.revoked).toContain(made);
  });
  test('is written as the app asks: size, formats and quality', async () => {
    fakes.canWrite.delete('image/webp');
    await show({ size: 128, quality: 0.6, square: true });
    await choose(photo);
    expect(all('dialog .soroe-ring')).toEqual([]);
    await press('Save');
    expect(fakes.writes).toEqual([
      { type: 'image/webp', quality: 0.6, width: 128, height: 128 },
      { type: 'image/jpeg', quality: 0.6, width: 128, height: 128 },
    ]);
    fakes.writes.length = 0;
    await show({ type: 'image/png' });
    await choose(photo);
    await press('Save');
    expect(fakes.writes.map((write) => write.type)).toEqual(['image/png']);
  });
  test('cancelled, nothing is saved and the file is forgotten', async () => {
    const { onSave } = await show();
    await choose(photo);
    await press('Cancel');
    expect(dialog().open).toBe(false);
    expect(all('dialog canvas')).toEqual([]);
    expect(onSave).not.toHaveBeenCalled();
    expect(picture()).toBeNull();
  });
  test('that the browser does not open is said in the dialog, and cannot be saved', async () => {
    await show();
    await choose(new File(['x'], 'IMG_1.HEIC', { type: 'image/heic' }));
    expect(dialog().open).toBe(true);
    expect(alerts()).toEqual([
      'This browser cannot open HEIC pictures. Choose a JPEG, PNG or WebP file.',
    ]);
    expect(button('Save').disabled).toBe(true);
  });
});

describe('a file that is refused', () => {
  test('because it is no picture, not of the kinds that are taken, or too large', async () => {
    await show({ accept: 'image/png,image/jpeg', maxFileSize: 2 });
    await choose(new File(['notes'], 'notes.txt', { type: 'text/plain' }));
    expect(alerts()).toEqual(['This file could not be read as a picture. Choose another one.']);
    await choose(new File(['x'], 'a.gif', { type: 'image/gif' }));
    expect(alerts()).toEqual(['This file could not be read as a picture. Choose another one.']);
    await choose(new File(['12345'], 'big.png', { type: 'image/png' }));
    expect(alerts()).toEqual(['The file is larger than 0 MB. Choose a smaller one.']);
    expect(dialog().open).toBe(false);
    // The next good one takes the message away
    await choose(new File(['1'], 'me.jpg', { type: 'image/jpeg' }));
    expect(dialog().open).toBe(true);
    expect(alerts().filter((text) => text.startsWith('The file'))).toEqual([]);
  });
  test('the most is said in megabytes', async () => {
    await show({ maxFileSize: 2_500_000 });
    await choose(new File([new Uint8Array(2_500_001)], 'big.png', { type: 'image/png' }));
    expect(alerts()).toEqual(['The file is larger than 2.5 MB. Choose a smaller one.']);
  });
  test('while the dialog is open, it is said there, and the picture that is being cut stays', async () => {
    await show({ accept: 'image/jpeg' });
    await choose(photo);
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    const files = [new File(['x'], 'a.gif', { type: 'image/gif' })];
    Object.defineProperty(paste, 'clipboardData', { value: { files } });
    dialog().dispatchEvent(paste);
    await flush(60);
    expect(one('dialog [role="alert"]').textContent).toBe(
      'This file could not be read as a picture. Choose another one.',
    );
    expect(alerts()).toHaveLength(1);
    expect(button('Save').disabled).toBe(false);
  });
  test('while the part is disabled, nothing is taken', async () => {
    await show({ disabled: true, src: '/a.png', onRemove: () => undefined });
    expect(
      all('button')
        .slice(0, 2)
        .map((el) => (el as HTMLButtonElement).disabled),
    ).toEqual([true, true]);
    await choose(photo);
    expect(dialog().open).toBe(false);
  });
});

describe('when the app cannot keep it', () => {
  test('the dialog stays with the picture as it was set, says so, and Save tries again', async () => {
    let tries = 0;
    const onSave = mock(async () => {
      tries += 1;
      if (tries === 1) throw new Error('503');
    });
    await show({ onSave });
    await choose(photo);
    await press('Save');
    expect(dialog().open).toBe(true);
    expect(alerts()).toEqual(['The picture could not be saved. Try again.']);
    expect(picture()).toBeNull();
    await press('Save');
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(dialog().open).toBe(false);
    expect(alerts()).toEqual([]);
  });
  test('while it is on its way the button turns, and the dialog cannot be left', async () => {
    let done: () => void = () => undefined;
    const onSave = mock(
      () =>
        new Promise<void>((resolve) => {
          done = resolve;
        }),
    );
    await show({ onSave });
    await choose(photo);
    await press('Save');
    expect(button('Save').getAttribute('aria-busy')).toBe('true');
    expect(button('Cancel').disabled).toBe(true);
    const escape = new Event('cancel', { cancelable: true });
    dialog().dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    done();
    await flush(60);
    expect(dialog().open).toBe(false);
    // Afterwards Escape closes again
    const later = new Event('cancel', { cancelable: true });
    dialog().dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
  });
});

describe('removing', () => {
  test('shows the letters again and says so', async () => {
    const onRemove = mock(async () => undefined);
    await show({ src: '/aiko.png', onRemove });
    await press('Remove picture');
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(picture()).toBeNull();
    expect(said()).toBe('Picture removed');
    expect(texts()).not.toContain('Remove picture');
  });
  test('that fails leaves the picture and says so', async () => {
    await show({ src: '/aiko.png', onRemove: () => Promise.reject(new Error('503')) });
    await press('Remove picture');
    expect(picture()).toBe('/aiko.png');
    expect(alerts()).toEqual(['The picture could not be removed. Try again.']);
  });
});

describe('dropping and pasting', () => {
  const transfer = (files: File[]) => ({ types: ['Files'], files });
  const fire = async (type: string, key: string, data: unknown): Promise<Event> => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, key, { value: data });
    one('[role="group"]').dispatchEvent(event);
    await flush(60);
    return event;
  };
  test('a file held over the picture is asked for, and dropped it goes to the dialog', async () => {
    await show({ square: true });
    await fire('dragover', 'dataTransfer', transfer([photo]));
    expect(one('.soroe-drop').textContent).toBe('Drop the picture here');
    expect(one('.soroe-drop').className).toContain('is-square');
    const dropped = await fire('drop', 'dataTransfer', transfer([photo]));
    expect(dropped.defaultPrevented).toBe(true);
    expect(all('.soroe-drop')).toEqual([]);
    expect(dialog().open).toBe(true);
  });
  test('a picture pasted while the focus is in the part goes there too', async () => {
    await show();
    await fire('paste', 'clipboardData', transfer([photo]));
    expect(dialog().open).toBe(true);
    expect(one('dialog h2').textContent).toBe('Adjust the picture');
  });
});
