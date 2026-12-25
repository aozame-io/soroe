/** Files on their way, and a conversation whose messages are still loading. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { Upload } from '../../../packages/ui/jsx/index';
import type { LoadProps } from '../../../packages/ui/jsx/lib/loadState';
import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);
const texts = (selector: string): string[] => all(selector).map((el) => el.textContent);

describe('files that are sent', () => {
  const FILES: Upload[] = [
    { id: 'a', name: 'a.png', detail: '2 MB', busy: true, progress: 0.4 },
    { id: 'b', name: 'b.pdf', busy: true },
    { id: 'c', name: 'c.txt', error: 'The connection was lost.' },
    { id: 'd', name: 'd.zip', src: '/d.png' },
  ];
  const told = () => mock<(item: Upload) => void>();
  const calls = { onCancel: told(), onRetry: told(), onRemove: told() };
  const list = { label: 'Attachments', items: FILES, ...calls };

  test('each shows how far it is, or why it did not arrive, and the button it needs', () => {
    draw(ui.UploadList, list);
    expect(all('progress').map((el) => el.getAttribute('aria-label'))).toEqual(['Uploading a.png']);
    expect(texts('.soroe-detail')).toEqual(['2 MB40%']);
    expect(one('[role="img"]').getAttribute('aria-label')).toBe('Uploading b.pdf');
    expect(texts('.soroe-error')).toEqual(['The connection was lost.']);
    expect(all('button').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Cancel the upload of a.png',
      'Cancel the upload of b.pdf',
      'Try again, c.txt',
      'Remove c.txt',
      'Remove d.zip',
    ]);
    all('button').forEach((el) => {
      el.click();
    });
    const ids = Object.values(calls).map((fn) => fn.mock.calls.map(([item]) => item.id));
    expect(ids).toEqual([['a', 'b'], ['c'], ['c', 'd']]);
  });
  test('a check stands only on what arrived: not on what is chosen, on its way or refused', () => {
    const a = { id: 'a', name: 'a.png', detail: '2 MB' };
    const shown = (item: Partial<Upload>): string[] => {
      draw(ui.UploadList, { ...list, items: [{ ...a, ...item }] });
      const said = texts('.soroe-done');
      clear();
      return said;
    };
    expect(shown({ done: true })).toEqual(['Uploaded']);
    expect(shown({ done: true, detail: undefined })).toEqual(['Uploaded']);
    expect(shown({})).toEqual([]);
    // Sent again with the old state still in it
    expect(shown({ done: true, busy: true })).toEqual([]);
    expect(shown({ done: true, error: 'Too large.' })).toEqual([]);
  });
  test('is said in the language of the app', async () => {
    const WORDS = { ja: ui.ja, zh: ui.zhHans };
    const InLanguage = ({ locale, items }: { locale: string; items: readonly Upload[] }) =>
      jsx(ui.UiProvider, {
        locale,
        words: WORDS,
        children: jsx(ui.UploadList, { ...list, items: [...items] }),
      });
    const [first] = FILES as [Upload, ...Upload[]];
    const saidIn = async (locale: string): Promise<(string | null)[]> => {
      draw(InLanguage, { locale, items: [first] });
      await flush(60);
      const names = ['progress', 'button'].map((el) => one(el).getAttribute('aria-label'));
      draw(InLanguage, { locale, items: [{ ...first, busy: false }] });
      await flush(60);
      const status = one('[role="status"]').textContent.trim();
      clear();
      return [...names, status];
    };
    expect(await saidIn('ja')).toEqual([
      'a.pngをアップロード中',
      'a.pngのアップロードをやめる',
      'a.pngをアップロードしました',
    ]);
    expect(await saidIn('zh-CN')).toEqual(['正在上传 a.png', '取消上传 a.png', 'a.png 已上传']);
  });
  test('without the callbacks there is no button', () => {
    draw(ui.UploadList, { label: 'Attachments', items: FILES });
    expect(all('button')).toEqual([]);
  });
  test('says once what arrived and what did not, and not what was there at first', async () => {
    draw(ui.UploadList, list);
    await flush(60);
    expect(one('[role="status"]').textContent).toBe('');
    const [a, b, ...others] = FILES as [Upload, Upload, ...Upload[]];
    const next = [{ ...a, busy: false }, { ...b, busy: false, error: 'Too large.' }, ...others];
    draw(ui.UploadList, { ...list, items: next });
    await flush(60);
    expect(one('[role="status"]').textContent.trim()).toBe('a.png uploaded b.pdf: Too large.');
  });
  test('the focus goes on when its button goes away', () => {
    draw(ui.UploadList, list);
    named('Remove d.zip').focus();
    named('Remove d.zip').click();
    expect(document.activeElement).toBe(named('Try again, c.txt'));
    named('Try again, c.txt').click();
    expect(document.activeElement).toBe(named('Remove c.txt'));
    draw(ui.UploadList, { ...list, items: FILES.slice(2, 3) });
    named('Remove c.txt').click();
    expect(document.activeElement).toBe(one('ul'));
  });
});

describe('a conversation', () => {
  const MessageList = ({ ids, load }: { ids: readonly string[]; load: LoadProps }) =>
    jsx(ui.ChatMessages, {
      label: 'Conversation',
      ...load,
      children: ids.map((id) => jsx(ui.ChatMessage, { key: id, name: 'Soroe', children: id })),
    });
  const show = async (ids: readonly string[], load?: LoadProps): Promise<void> => {
    draw(MessageList, { ids, load: load ?? { loading: false } });
    await flush(60);
  };
  /** What new messages say, and what loading says. */
  const said = (): string[] => texts('[role="status"]');

  test('the first messages are on their way, and are not read when they come', async () => {
    await show([], { loading: true });
    expect(one('[role="group"]').getAttribute('aria-busy')).toBe('true');
    expect(said()).toEqual(['', 'Loading']);
    await show(['one', 'two']);
    expect(said()).toEqual(['', '']);
    await show(['one', 'two', 'three']);
    expect(said()).toEqual(['Soroe, three', '']);
  });
  test('older messages come above, with the line at the top, and are not read either', async () => {
    await show(['three']);
    await show(['three'], { loading: 'Loading older messages' });
    expect(one('.soroe-list').firstElementChild?.textContent).toBe('Loading older messages');
    // One that is new is read also while older ones are on their way
    await show(['three', 'four'], { loading: true });
    expect(said()[0]).toBe('Soroe, four');
    await show(['one', 'two', 'three', 'four']);
    expect(said()).toEqual(['Soroe, four', '']);
  });
  test('an app that loads nothing gets one status, for the new messages', async () => {
    await show(['one'], {});
    expect(said()).toEqual(['']);
  });
  test('says that they did not come, with a way to try again', async () => {
    const onRetry = mock<() => void>();
    await show(['three'], { error: 'The older messages did not come.', onRetry });
    expect(said()[1]).toBe('The older messages did not come.');
    one('.soroe-load button').click();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
  test('a file shows how far it is, or why it was not sent', () => {
    const onRemove = mock<() => void>();
    const onRetry = mock<() => void>();
    const file = { name: 'a.pdf', detail: '2 MB', onRemove, onRetry };
    draw(ui.ChatAttachment, { ...file, busy: true, progress: 0.4 });
    expect(one('[role="progressbar"]').getAttribute('aria-valuenow')).toBe('0.4');
    expect(named('Cancel the upload of a.pdf').tagName).toBe('BUTTON');
    draw(ui.ChatAttachment, { ...file, busy: true });
    expect(one('[role="img"]').getAttribute('aria-label')).toBe('Uploading a.pdf');
    draw(ui.ChatAttachment, { ...file, error: 'Too large.' });
    expect(one('.soroe-file-detail').textContent).toBe('Too large.');
    expect(one('[role="status"]').textContent).toBe('a.pdf: Too large.');
    named('Try again, a.pdf').focus();
    named('Try again, a.pdf').click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(named('Remove a.pdf'));
  });
});
