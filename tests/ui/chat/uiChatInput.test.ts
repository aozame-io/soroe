/** The field of a chat, and the files that go with a message. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const nothing = (): ReturnType<typeof mock<() => void>> => mock(() => undefined);
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

type Props = Parameters<typeof ui.ChatInput>[0];
const sent = (): ReturnType<typeof mock<(text: string) => void>> => mock(() => undefined);
async function input(props: Partial<Props> = {}): Promise<void> {
  draw(ui.ChatInput, { label: 'Message', onSend: nothing(), ...props });
  // The text that the app keeps is set in an effect
  await flush(60);
}
const field = (): HTMLTextAreaElement => one('textarea') as HTMLTextAreaElement;
async function write(text: string): Promise<void> {
  field().value = text;
  field().dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
}
function press(init: KeyboardEventInit & { keyCode?: number } = {}): KeyboardEvent {
  const e = new KeyboardEvent('keydown', {
    key: 'Enter',
    bubbles: true,
    cancelable: true,
    ...init,
  });
  field().dispatchEvent(e);
  return e;
}
const submit = (): void => {
  one('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
};
const file = (name: string, kind = 'text/plain'): File => new File(['x'], name, { type: kind });
/** An event with files on it, as a drop and a paste carry them. */
function withFiles(name: string, key: 'dataTransfer' | 'clipboardData', files: File[]): Event {
  const e = new Event(name, { bubbles: true, cancelable: true });
  Object.defineProperty(e, key, { value: { types: files.length > 0 ? ['Files'] : [], files } });
  return e;
}

describe('the field of a chat', () => {
  test('it is one line with the name, and the button cannot send while it is empty', async () => {
    await input({ placeholder: 'Ask', className: 'mine' });
    expect([
      field().getAttribute('aria-label'),
      field().getAttribute('rows'),
      field().placeholder,
    ]).toEqual(['Message', '1', 'Ask']);
    expect(one('form').className).toBe('soroe-chat-input mine');
    const send = named('Send');
    expect([send.getAttribute('type'), send.getAttribute('aria-disabled')]).toEqual([
      'submit',
      'true',
    ]);
    // The files are only there with `onFiles`
    expect(all('input[type="file"]')).toEqual([]);
  });
  test('Enter sends the text without the space around it, and empties the field', async () => {
    const onSend = sent();
    const onChange = mock<(value: string) => void>(() => undefined);
    await input({ onSend, onChange });
    await write('  Hello\nthere  ');
    expect(named('Send').hasAttribute('aria-disabled')).toBe(false);
    expect(press().defaultPrevented).toBe(true);
    expect(onSend.mock.calls).toEqual([['Hello\nthere']]);
    expect(field().value).toBe('');
    expect(onChange.mock.calls).toEqual([['  Hello\nthere  '], ['']]);
    await flush();
    expect(named('Send').getAttribute('aria-disabled')).toBe('true');
  });
  test('Shift+Enter and the Enter that ends a conversion stay in the field', async () => {
    const onSend = sent();
    await input({ onSend });
    await write('こんにちは');
    expect(press({ shiftKey: true }).defaultPrevented).toBe(false);
    expect(press({ isComposing: true }).defaultPrevented).toBe(false);
    expect(press({ keyCode: 229 }).defaultPrevented).toBe(false);
    expect(onSend).not.toHaveBeenCalled();
    expect(field().value).toBe('こんにちは');
  });
  test('with `mod-enter`, Enter is a new line and the key hint says so', async () => {
    const onSend = sent();
    await input({ onSend, sendOn: 'mod-enter' });
    expect(field().getAttribute('enterkeyhint')).toBe('enter');
    await write('Hello');
    expect(press().defaultPrevented).toBe(false);
    press({ ctrlKey: true });
    expect(onSend.mock.calls).toEqual([['Hello']]);
  });
  test('an empty text is not sent, by the key or by the button', async () => {
    const onSend = sent();
    await input({ onSend });
    expect(field().getAttribute('enterkeyhint')).toBe('send');
    await write('   ');
    press();
    submit();
    expect(onSend).not.toHaveBeenCalled();
  });
  test('the button sends too', async () => {
    const onSend = sent();
    await input({ onSend });
    await write('Hello');
    submit();
    expect(onSend.mock.calls).toEqual([['Hello']]);
  });
  test('the field is as high as its text', async () => {
    await input();
    Object.defineProperty(field(), 'scrollHeight', { get: () => 72 });
    await write('one\ntwo\nthree');
    expect(field().style.height).toBe('72px');
  });
  test('while a reply comes in nothing is sent, and the button stops it', async () => {
    const onSend = sent();
    const onStop = nothing();
    await input({ onSend, onStop, busy: true });
    await write('Next');
    expect(all('[aria-label="Send"]')).toEqual([]);
    expect(named('Stop').className).toBe('soroe-send is-stop');
    press();
    expect(onSend).not.toHaveBeenCalled();
    expect(field().value).toBe('Next');
    submit();
    expect(onStop).toHaveBeenCalledTimes(1);
  });
  test('busy without a way to stop: the button to send is off', async () => {
    const onSend = sent();
    await input({ onSend, busy: true });
    await write('Next');
    expect(named('Send').getAttribute('aria-disabled')).toBe('true');
    submit();
    expect(onSend).not.toHaveBeenCalled();
  });
  test('`disabled` turns the field and the buttons off', async () => {
    const onSend = sent();
    await input({ onSend, disabled: true, onFiles: nothing(), value: 'Draft' });
    expect(field().disabled).toBe(true);
    expect(one('form').className).toBe('soroe-chat-input is-off');
    expect((named('Attach files') as HTMLButtonElement).disabled).toBe(true);
    submit();
    expect(onSend).not.toHaveBeenCalled();
  });
  test('a text that the app keeps is shown, and a new one replaces it', async () => {
    await input({ value: 'Draft' });
    expect(field().value).toBe('Draft');
    expect(named('Send').hasAttribute('aria-disabled')).toBe(false);
    await input({ value: '' });
    expect(field().value).toBe('');
    expect(named('Send').getAttribute('aria-disabled')).toBe('true');
  });
  test('the names of the buttons can be given', async () => {
    await input({ sendLabel: 'Post', attachLabel: 'Add', onFiles: nothing() });
    expect([named('Post').title, named('Add').title]).toEqual(['Post', 'Add']);
    await input({ stopLabel: 'Halt', busy: true, onStop: nothing() });
    expect(named('Halt').title).toBe('Halt');
  });
  test('more buttons go beside the field', async () => {
    await input({ tools: 'mic' });
    expect(one('.soroe-row').textContent).toBe('mic');
  });
});

describe('files in the field of a chat', () => {
  test('with what is attached, an empty text can be sent', async () => {
    const onSend = sent();
    await input({ onSend, attachments: 'a file' });
    expect([
      one('.soroe-attached').getAttribute('role'),
      one('.soroe-attached').getAttribute('aria-label'),
      one('.soroe-attached').textContent,
    ]).toEqual(['group', 'Attached files', 'a file']);
    submit();
    expect(onSend.mock.calls).toEqual([['']]);
  });
  test('the button opens the list of the browser, which tells the files of the kinds asked for', async () => {
    const onFiles = mock<(files: File[]) => void>(() => undefined);
    await input({ onFiles, accept: '.png' });
    const chooser = one('input[type="file"]') as HTMLInputElement;
    expect([chooser.hidden, chooser.multiple, chooser.accept, chooser.tabIndex]).toEqual([
      true,
      true,
      '.png',
      -1,
    ]);
    const opened = nothing();
    chooser.click = opened;
    named('Attach files').click();
    expect(opened).toHaveBeenCalledTimes(1);
    const picture = file('a.png', 'image/png');
    const files = [picture, file('b.txt')];
    Object.defineProperty(chooser, 'files', { get: () => files, configurable: true });
    chooser.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onFiles.mock.calls).toEqual([[[picture]]]);
    // The same file can be chosen again
    expect(chooser.value).toBe('');
  });
  test('without kinds, every file is taken, and choosing none tells nothing', async () => {
    const onFiles = mock<(files: File[]) => void>(() => undefined);
    await input({ onFiles });
    const chooser = one('input[type="file"]') as HTMLInputElement;
    expect(chooser.hasAttribute('accept')).toBe(false);
    chooser.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onFiles).not.toHaveBeenCalled();
  });
  test('a pasted file is told and its name is not typed; pasted text is left to the browser', async () => {
    const onFiles = mock<(files: File[]) => void>(() => undefined);
    await input({ onFiles });
    const files = [file('shot.png', 'image/png')];
    const paste = withFiles('paste', 'clipboardData', files);
    field().dispatchEvent(paste);
    expect(paste.defaultPrevented).toBe(true);
    expect(onFiles.mock.calls).toEqual([[files]]);
    const text = withFiles('paste', 'clipboardData', []);
    field().dispatchEvent(text);
    expect(text.defaultPrevented).toBe(false);
  });
  test('without `onFiles` a pasted file is left to the browser', async () => {
    await input();
    const paste = withFiles('paste', 'clipboardData', [file('shot.png')]);
    field().dispatchEvent(paste);
    expect(paste.defaultPrevented).toBe(false);
  });
  test('a file over it marks it, and a drop tells the file', async () => {
    const onFiles = mock<(files: File[]) => void>(() => undefined);
    await input({ onFiles });
    const files = [file('a.txt')];
    const over = withFiles('dragover', 'dataTransfer', files);
    one('form').dispatchEvent(over);
    await flush();
    expect(over.defaultPrevented).toBe(true);
    expect(one('form').className).toBe('soroe-chat-input is-over');
    one('form').dispatchEvent(new Event('dragleave', { bubbles: true }));
    await flush();
    expect(one('form').className).toBe('soroe-chat-input');
    const drop = withFiles('drop', 'dataTransfer', files);
    one('form').dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
    expect(onFiles.mock.calls).toEqual([[files]]);
  });
  test('a text that is dragged over is not taken, and a file is not where there are no files', async () => {
    const onFiles = mock<(files: File[]) => void>(() => undefined);
    await input({ onFiles });
    const over = withFiles('dragover', 'dataTransfer', []);
    one('form').dispatchEvent(over);
    const drop = withFiles('drop', 'dataTransfer', []);
    one('form').dispatchEvent(drop);
    expect([over.defaultPrevented, drop.defaultPrevented]).toEqual([false, false]);
    clear();
    await input();
    const fileOver = withFiles('dragover', 'dataTransfer', [file('a.txt')]);
    one('form').dispatchEvent(fileOver);
    const fileDrop = withFiles('drop', 'dataTransfer', [file('a.txt')]);
    one('form').dispatchEvent(fileDrop);
    // The page is not left for the file, though nothing takes it
    expect([fileOver.defaultPrevented, fileDrop.defaultPrevented]).toEqual([false, true]);
    expect(onFiles).not.toHaveBeenCalled();
  });
});

describe('a file of a message', () => {
  test('it shows the name and more about it, with a paperclip', () => {
    draw(ui.ChatAttachment, { name: 'Report.pdf', detail: '240 KB' });
    expect([one('.soroe-file-name').textContent, one('.soroe-file-detail').textContent]).toEqual([
      'Report.pdf',
      '240 KB',
    ]);
    expect(all('.soroe-file-icon svg')).toHaveLength(1);
    expect(all('button, a, img')).toEqual([]);
  });
  test('a picture stands for it, and says nothing to screen readers', () => {
    draw(ui.ChatAttachment, { name: 'Shot.png', src: '/shot.png' });
    expect([one('img').getAttribute('src'), one('img').getAttribute('alt')]).toEqual([
      '/shot.png',
      '',
    ]);
  });
  test('with `href` the name is a link, with `onRemove` a button takes it away', () => {
    const onRemove = nothing();
    draw(ui.ChatAttachment, { name: 'Report.pdf', href: '/report.pdf', onRemove });
    expect([one('a').textContent, one('a').getAttribute('href')]).toEqual([
      'Report.pdf',
      '/report.pdf',
    ]);
    named('Remove Report.pdf').click();
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
