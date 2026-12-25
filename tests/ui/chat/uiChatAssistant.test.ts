/** What an assistant shows besides its answer: what it thought, the tools it used, its sources. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const nothing = (): ReturnType<typeof mock<() => void>> => mock(() => undefined);
const ui = await import('../../../packages/ui/jsx/index');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

afterEach(clear);

const fold = (): HTMLDetailsElement => one('details') as HTMLDetailsElement;
type Reasoning = Parameters<typeof ui.ChatReasoning>[0];
async function think(props: Partial<Reasoning>): Promise<void> {
  draw(ui.ChatReasoning, { children: 'First the dates.', ...props });
  await flush(60);
}

describe('what the assistant thought', () => {
  test('it is closed below a line that says what it is', async () => {
    await think({});
    expect([fold().open, one('summary').textContent, one('.soroe-thought').textContent]).toEqual([
      false,
      'Thought process',
      'First the dates.',
    ]);
  });
  test('while it comes in it is open, and it closes when that is over', async () => {
    await think({ streaming: true });
    expect([fold().open, one('summary').textContent]).toEqual([true, 'Thinking']);
    expect(all('.is-coming')).toHaveLength(1);
    await think({ streaming: false, label: 'Thought for 8 seconds' });
    expect([fold().open, one('summary').textContent]).toEqual([false, 'Thought for 8 seconds']);
  });
  test('one that the person opened stays as they left it', async () => {
    await think({ streaming: true });
    one('summary').click();
    fold().open = false;
    fold().dispatchEvent(new Event('toggle'));
    await think({ streaming: true, children: 'First the dates. Then the places.' });
    expect(fold().open).toBe(false);
    fold().open = true;
    fold().dispatchEvent(new Event('toggle'));
    await think({ streaming: false });
    expect(fold().open).toBe(true);
  });
  test('it can start open', async () => {
    await think({ open: true });
    expect(fold().open).toBe(true);
  });
});

type Tool = Parameters<typeof ui.ChatTool>[0];
const toolOf = (props: Tool): void => draw(ui.ChatTool, props);
const said = (): string => one('[role="status"]').textContent;
/** Draws one tool inside a list of messages, again for a change. */
async function inList(tool: Tool | undefined): Promise<void> {
  const children = [jsx(ui.ChatMessage, { name: 'Soroe', children: 'Let me look.' }, 'a')];
  if (tool !== undefined) children.push(jsx(ui.ChatTool, tool, 'tool'));
  draw(ui.ChatMessages, { label: 'Talk', children });
  await flush(60);
}

describe('a tool', () => {
  test('it has its name, what it is called with and how far it is', () => {
    toolOf({ name: 'Search the web', detail: 'green tea', state: 'failed' });
    const tool = one('.soroe-tool');
    expect([tool.getAttribute('role'), tool.getAttribute('aria-label'), tool.className]).toEqual([
      'group',
      'Search the web',
      'soroe-tool is-failed',
    ]);
    expect([one('.soroe-detail').textContent, one('.soroe-state').textContent]).toEqual([
      'green tea',
      'Failed',
    ]);
    expect(all('details')).toHaveLength(0);
  });
  test.each([
    ['waiting', 'Waiting for your answer'],
    ['done', 'Done'],
    ['failed', 'Failed'],
    ['denied', 'Not run'],
  ] as const)('a tool that is %s says so', (state, text) => {
    toolOf({ name: 'Send', state });
    expect(one('.soroe-state').textContent).toBe(text);
  });
  test('the state can be said in other words, and the icon can be another', () => {
    toolOf({ name: 'Send', stateLabel: '3 results', icon: jsx('i', { id: 'mine' }) });
    expect(one('.soroe-state').textContent).toBe('3 results');
    expect(all('#mine')).toHaveLength(1);
  });
  test('an icon of its own does not hide that it failed or waits', () => {
    (['failed', 'denied', 'waiting', 'running'] as const).forEach((state) => {
      toolOf({ name: 'Send', state, icon: jsx('i', { id: 'mine' }) });
      expect(all('#mine')).toHaveLength(0);
    });
  });
  test('what went in and came out is folded away', () => {
    toolOf({ name: 'Search', children: 'three pages' });
    expect([fold().open, one('.soroe-inside').textContent]).toEqual([false, 'three pages']);
    toolOf({ name: 'Search', open: true, children: 'three pages' });
    expect(fold().open).toBe(true);
  });
  test('a tool that waits asks, and the answer is told with the focus on the tool', () => {
    const onAllow = nothing();
    const onDeny = nothing();
    const props = { name: 'Send the email', question: 'Send it to Mio?', onAllow, onDeny };
    toolOf({ ...props, state: 'waiting' });
    const [allow, deny] = all('.soroe-answers button');
    expect([one('.soroe-question').textContent, allow?.textContent, deny?.textContent]).toEqual([
      'Send it to Mio?',
      'Allow',
      'Don’t allow',
    ]);
    allow?.click();
    expect([onAllow.mock.calls.length, document.activeElement]).toEqual([1, one('.soroe-tool')]);
    deny?.click();
    expect(onDeny).toHaveBeenCalledTimes(1);
    toolOf({ ...props, state: 'running' });
    expect(all('.soroe-ask')).toHaveLength(0);
  });
  test('the buttons have the names they are given, and only those that are wanted show', () => {
    toolOf({ name: 'Send', state: 'waiting', onAllow: nothing(), allowLabel: 'Send' });
    expect(all('.soroe-answers button').map((b) => b.textContent)).toEqual(['Send']);
    toolOf({ name: 'Send', state: 'waiting', onDeny: nothing(), denyLabel: 'Skip' });
    expect(all('.soroe-answers button').map((b) => b.textContent)).toEqual(['Skip']);
    toolOf({ name: 'Send', state: 'waiting' });
    expect(all('.soroe-ask')).toHaveLength(0);
  });
  test('in a list, a tool that starts to wait is read at once, and so is what became of it', async () => {
    await inList(undefined);
    await inList({ name: 'Send the email', state: 'running' });
    expect(said()).toBe('');
    await inList({ name: 'Send the email', state: 'waiting' });
    expect(said()).toBe('Send the email, Waiting for your answer');
    await inList({ name: 'Send the email', state: 'waiting', detail: 'to Mio' });
    expect(said()).toBe('Send the email, Waiting for your answer');
    await inList({ name: 'Send the email', state: 'denied' });
    expect(said()).toBe('Send the email, Not run');
    await inList({ name: 'Send the email', state: 'done' });
    expect(said()).toBe('Send the email, Not run');
  });
  test('one in a message from before, loaded later, is not read; one of the newest message is', async () => {
    const ask = { name: 'Send the email', state: 'waiting' } as const;
    const message = (id: string, tool?: Tool): unknown =>
      jsx(
        ui.ChatMessage,
        { name: 'Soroe', tools: tool === undefined ? undefined : jsx(ui.ChatTool, tool) },
        id,
      );
    const show = async (children: unknown[]): Promise<void> => {
      draw(ui.ChatMessages, { label: 'Talk', children });
      await flush(60);
    };
    await show([message('b'), message('c')]);
    await show([message('a', ask), message('b'), message('c')]);
    expect(said()).toBe('');
    // Asked in a message that was there, while the person had already written the next one
    await show([message('a', ask), message('b', ask), message('c')]);
    expect(said()).toBe('Send the email, Waiting for your answer');
  });
  test('one that waits when the list is first drawn is not read', async () => {
    await inList({ name: 'Send the email', state: 'waiting' });
    expect(said()).toBe('');
  });
});

describe('the sources of an answer', () => {
  /** Written in pieces: the linter takes the whole for a link that somebody meant. */
  const script = ['java', 'script:alert(1)'].join('');
  const items = [
    { title: 'Brewing tea', href: 'https://example.com/tea', site: 'example.com' },
    { title: 'Our guide', href: '/guide' },
    { title: 'A trap', href: script },
    { title: 'Another', href: ` ${script.toUpperCase()}` },
  ];
  test('they are numbered below a line with their count', () => {
    draw(ui.ChatSources, { items });
    expect([fold().open, one('summary').textContent, all('ol > li').length]).toEqual([
      false,
      '4 sources',
      4,
    ]);
    expect(one('.soroe-site').textContent).toBe('example.com');
  });
  test('only an address of the web or of the site becomes a link', () => {
    draw(ui.ChatSources, { items, open: true });
    expect(
      all('ol a').map((a) => [a.textContent, a.getAttribute('href'), a.getAttribute('target')]),
    ).toEqual([
      ['Brewing tea', 'https://example.com/tea', null],
      ['Our guide', '/guide', null],
    ]);
    expect(fold().open).toBe(true);
  });
  test('links can open in a new tab, and the line can say something else', () => {
    draw(ui.ChatSources, { items: items.slice(0, 1), newTab: true, label: 'Read on' });
    const link = one('ol a') as HTMLAnchorElement;
    expect([link.target, link.rel, one('summary').textContent]).toEqual([
      '_blank',
      'noopener noreferrer',
      'Read on',
    ]);
  });
  test('a page that is named twice is listed twice', () => {
    const twice = [items[0], items[1], items[0]].flatMap((item) => item ?? []);
    draw(ui.ChatSources, { items: twice });
    draw(ui.ChatSources, { items: twice.slice(1) });
    expect(all('ol a').map((a) => a.textContent)).toEqual(['Our guide', 'Brewing tea']);
  });
  test('one page is one source', () => {
    draw(ui.ChatSources, { items: items.slice(0, 1) });
    expect(one('summary').textContent).toBe('1 source');
  });
});

test('the parts of an assistant have their words in each language', () => {
  expect([en.thinking, en.thought, en.toolRunning, en.toolWaiting, en.toolFailed]).toEqual([
    'Thinking',
    'Thought process',
    'Running',
    'Waiting for your answer',
    'Failed',
  ]);
  expect([en.toolDenied, en.allow, en.deny, en.replyVersions, en.goodReply, en.badReply]).toEqual([
    'Not run',
    'Allow',
    'Don’t allow',
    'Versions of this reply',
    'Good reply',
    'Bad reply',
  ]);
  expect([en.sources(1), en.sources(3), ja.sources(3), zhHans.sources(3)]).toEqual([
    '1 source',
    '3 sources',
    '出典 3 件',
    '3 个来源',
  ]);
  expect([ja.thinking, ja.allow, ja.nextVersion, zhHans.thinking, zhHans.deny]).toEqual([
    '考え中',
    '許可する',
    '次の版',
    '思考中',
    '不允许',
  ]);
});
