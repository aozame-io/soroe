/** Controls パネルの保存バー: いつ出るか、サーバーに何を送るか、結果をどう見せるか。 */
import { beforeAll, beforeEach, describe, expect, test } from 'bun:test';

import { isRecord } from '../../../src/guards';
import { deliver, flush, setupDom, waitFor } from '../../dom';
import { $, $$, bootManager, entry, managerConfigScript, type Boot } from '../../managerBoot';

setupDom(managerConfigScript());

let manager: Boot;
let sent: unknown[] = [];
let answer = (): Response => Response.json({ success: true, payload: {} });

const prepare = (args: Record<string, unknown>, more: Record<string, unknown> = {}): void => {
  deliver(
    {
      type: 'storyPrepared',
      id: 'button--primary',
      args,
      initialArgs: { label: 'Hi', size: 'm', onClick: { __fn: 'fn' }, at: new Date(0) },
      argTypes: { label: { control: 'text' }, size: { control: 'text' } },
      parameters: {},
      storyGlobals: {},
      ...more,
    },
    manager.preview.win,
  );
};
const INITIAL = { label: 'Hi', size: 'm', onClick: { __fn: 'fn' }, at: new Date(0) };
const bar = (): HTMLElement | undefined => $$('.soroe-save-bar')[0];
const click = (label: string, within = '.soroe-save-bar'): void => {
  $$(`${within} button`)
    .find((b) => b.textContent === label)
    ?.click();
};
const resets = (): number =>
  manager.preview.posted.filter((m) => isRecord(m) && m['type'] === 'resetArgs').length;

beforeAll(async () => {
  manager = await bootManager({
    url: '/?path=/story/button--primary',
    entries: [entry('Button', 'Primary'), entry('Button', 'Other')],
    fetchOther: (url, init) => {
      if (!url.endsWith('/__soroe/save-story')) return undefined;
      if (typeof init?.body === 'string') sent.push(JSON.parse(init.body));
      // ファイルが書かれて、preview がストーリーを読み直した
      setTimeout(() => prepare(INITIAL), 5);
      return answer();
    },
  });
  deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, manager.preview.win);
});

beforeEach(() => {
  sent = [];
  manager.preview.posted.length = 0;
});

describe('save from controls', () => {
  test('the bar shows while args differ, and Reset takes them back', () => {
    prepare(INITIAL);
    expect(bar()).toBeUndefined();
    prepare({ ...INITIAL, label: 'Bye' });
    expect(bar()?.textContent).toContain('You modified this story');
    click('Reset');
    expect(resets()).toBe(1);
    prepare(
      { ...INITIAL, label: 'Bye' },
      { parameters: { controls: { disableSaveFromUI: true } } },
    );
    expect(bar()).toBeUndefined();
    prepare({ ...INITIAL, label: 'Bye' }, { argTypes: { label: { control: false } } });
    expect(bar()).toBeUndefined();
  });

  test('the focus moves to the open tab when the bar goes away with it, and else stays', () => {
    prepare({ ...INITIAL, label: 'Bye' });
    $('.soroe-save-bar button').focus();
    prepare(INITIAL);
    expect(bar()).toBeUndefined();
    expect(document.activeElement).toBe($('.soroe-tabs-tab[aria-selected="true"]'));

    prepare({ ...INITIAL, label: 'Bye' });
    $('#ctl-label').focus();
    prepare(INITIAL);
    expect(document.activeElement).toBe($('#ctl-label'));
  });

  test('the tab counts the args it lists, without the hidden ones', () => {
    const count = () => $$('.soroe-tabs-tab .soroe-badge').map((el) => el.textContent);
    prepare(INITIAL);
    expect(count()).toEqual(['2']);
    prepare(INITIAL, {
      argTypes: { label: { control: 'text' }, size: { table: { disable: true } } },
    });
    expect(count()).toEqual(['1']);
  });

  test('typing keeps the input and adds the bar next to it', () => {
    prepare(INITIAL);
    const input = $('#ctl-label');
    input.focus();
    deliver(
      { type: 'argsUpdated', id: 'button--primary', args: { ...INITIAL, label: 'B' } },
      manager.preview.win,
    );
    expect($('#ctl-label')).toBe(input);
    expect(bar()).toBeDefined();
    deliver({ type: 'argsUpdated', id: 'button--primary', args: INITIAL }, manager.preview.win);
    expect($('#ctl-label')).toBe(input);
    expect(bar()).toBeUndefined();
  });

  test('Update story sends the changed args only', async () => {
    answer = () => Response.json({ success: true, payload: { sourceStoryName: 'Primary' } });
    prepare({ ...INITIAL, label: 'Bye', at: new Date(1), list: [{ a: 1 }], gone: undefined });
    click('Update story');
    await waitFor(() => $('.soroe-toast').textContent.includes('Updated story Primary.'));
    expect(sent).toEqual([
      {
        csfId: 'button--primary',
        args: { label: 'Bye', at: { __date: '1970-01-01T00:00:00.001Z' }, list: [{ a: 1 }] },
      },
    ]);
    expect(resets()).toBe(1);
  });

  test('a refusal and a value that is not data are shown', async () => {
    answer = () => Response.json({ success: false, error: 'No way' }, { status: 422 });
    prepare({ ...INITIAL, label: 'Bye' });
    click('Update story');
    await waitFor(() => $('.soroe-toast').textContent.includes('No way'));
    expect(resets()).toBe(0);
    answer = () => new Response('oops', { status: 502 });
    prepare({ ...INITIAL, label: 'Bye' });
    click('Update story');
    await waitFor(() => $('.soroe-toast').textContent.includes('HTTP 502'));
    prepare({ ...INITIAL, label: { icon: { __element: 'b' } } });
    click('Update story');
    await waitFor(() => $('.soroe-toast').textContent.includes('Cannot save arg "label"'));
    expect(sent).toHaveLength(2);
  });

  test('dates are sent as dates wherever they are, and what is not data is refused', async () => {
    answer = () => Response.json({ success: true, payload: { sourceStoryName: 'Primary' } });
    const range = { from: new Date(0), days: [new Date(1)], to: new Date(Number.NaN) };
    prepare({ ...INITIAL, range });
    click('Update story');
    await waitFor(() => $('.soroe-toast').textContent.includes('Updated story Primary.'));
    expect(sent).toMatchObject([
      {
        args: {
          range: {
            from: { __date: '1970-01-01T00:00:00.000Z' },
            days: [{ __date: '1970-01-01T00:00:00.001Z' }],
            to: null,
          },
        },
      },
    ]);
    // what the preview could not send whole: writing it would lose the rest
    // oxlint-disable-next-line no-restricted-syntax -- 保存のたびに出る知らせを順に見る
    for (const lost of [/a/u, ['[Circular]'], { list: '[…]' }, Array.from({ length: 100 })]) {
      $('.soroe-toast').textContent = '';
      prepare({ ...INITIAL, size: lost });
      click('Update story');
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await waitFor(() => $('.soroe-toast').textContent.includes('Cannot save arg "size"'));
    }
    expect(sent).toHaveLength(1);
  });

  test('saving once at a time: the buttons wait for the answer', async () => {
    prepare({ ...INITIAL, label: 'Bye' });
    const { fetch } = globalThis;
    const waiting = Promise.withResolvers<Response>();
    let asked = 0;
    const hold = async (): Promise<Response> => {
      asked += 1;
      const answered = await waiting.promise;
      return answered.clone();
    };
    globalThis.fetch = Object.assign(hold, { preconnect: () => undefined });
    const waits = (name: string, within: string): boolean | undefined =>
      $$(`${within} button`)
        .find((b) => b.textContent === name)
        // `aria-disabled` while it waits: a button that turns `disabled` loses the focus
        ?.matches('[disabled], [aria-disabled="true"]');
    const submit = (): Event => {
      const event = new Event('submit', { cancelable: true });
      $('.soroe-dialog form').dispatchEvent(event);
      return event;
    };
    click('Create new story');
    const input = $('.soroe-dialog input') as HTMLInputElement;
    expect(waits('Create', '.soroe-dialog')).toBe(true);
    input.value = 'New';
    input.dispatchEvent(new Event('input'));
    await flush();
    expect(waits('Create', '.soroe-dialog')).toBe(false);
    // the page would load again
    expect(submit().defaultPrevented).toBe(true);
    await flush();
    expect(waits('Create', '.soroe-dialog')).toBe(true);
    submit();
    click('Update story');
    await flush();
    expect(waits('Update story', '.soroe-save-bar')).toBe(true);
    click('Update story');
    click('Create', '.soroe-dialog');
    await flush();
    expect(asked).toBe(2);
    waiting.resolve(Response.json({ success: false, error: 'no' }, { status: 422 }));
    await waitFor(() => $$('.soroe-dialog .soroe-feedback-error').length > 0);
    await flush();
    expect(waits('Create', '.soroe-dialog')).toBe(false);
    expect(waits('Update story', '.soroe-save-bar')).toBe(false);
    globalThis.fetch = fetch;
    click('Cancel', '.soroe-dialog');
  });

  test('Create new story asks for a name, then opens the story', async () => {
    prepare({ ...INITIAL, label: 'Bye' });
    click('Create new story');
    const input = $('.soroe-dialog input');
    if (!(input instanceof HTMLInputElement)) throw new Error('no input');
    const submit = (): void => {
      $('.soroe-dialog form').dispatchEvent(new Event('submit', { cancelable: true }));
    };
    submit();
    expect(sent).toEqual([]);
    input.value = '1 my new-story!';
    input.dispatchEvent(new Event('input'));
    expect(input.value).toBe('MyNewStory');
    await flush();

    answer = () =>
      Response.json({ success: false, error: 'Story already exists.' }, { status: 422 });
    submit();
    await waitFor(() => $$('.soroe-dialog .soroe-feedback-error').length > 0);
    expect($('.soroe-dialog .soroe-feedback-error').textContent).toBe('Story already exists.');
    await flush();

    const payload = {
      sourceStoryName: 'Primary',
      newStoryName: 'Other',
      newStoryId: 'button--other',
    };
    answer = () => Response.json({ success: true, payload });
    prepare({ ...INITIAL, label: 'Bye' });
    submit();
    await waitFor(
      () => new URLSearchParams(location.search).get('path') === '/story/button--other',
    );
    expect($$('.soroe-dialog')).toEqual([]);
    expect(sent.at(-1)).toEqual({
      csfId: 'button--primary',
      name: 'MyNewStory',
      args: { label: 'Bye' },
      unchanged: { size: 'm', at: { __date: '1970-01-01T00:00:00.000Z' } },
    });
    expect($('.soroe-toast').textContent).toContain('Added story Other based on Primary.');
  });

  test('Cancel closes the dialog', () => {
    manager.api.selectStory('button--primary');
    prepare({ ...INITIAL, label: 'Bye' });
    click('Create new story');
    click('Cancel', '.soroe-dialog');
    expect($$('.soroe-dialog')).toEqual([]);
  });
});
