/** What people need to talk with each other: the list of conversations, reactions, quotes, who read it. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

afterEach(clear);

/** What a screen reader says of it, but for the names of pictures. */
const said = (el: Element): string => {
  const copy = el.cloneNode(true);
  if (!(copy instanceof Element)) return '';
  copy.querySelectorAll('[aria-hidden]').forEach((hidden) => {
    hidden.remove();
  });
  return copy.textContent.replaceAll(/\s+/gu, ' ').trim();
};

describe('the list of conversations', () => {
  const trip = {
    id: 'trip',
    name: 'Trip',
    group: true,
    pinned: true,
    muted: true,
    mentioned: true,
    unread: 128,
    time: '10:46',
    text: 'Lunch?',
  };
  test('says that it is on its way or did not come, in place of the rows or below them', () => {
    const base = { label: 'Talks', empty: 'No talks yet' };
    const status = (): string => one('[role="status"]').textContent;
    draw(ui.ConversationList, { ...base, items: [], loading: true });
    expect([all('ul').length, status()]).toEqual([0, 'Loading']);
    draw(ui.ConversationList, { ...base, items: [trip], loading: true });
    expect(named('Talks').getAttribute('aria-busy')).toBe('true');
    expect(named('Talks').nextElementSibling?.textContent).toBe('Loading');
    const onRetry = mock();
    draw(ui.ConversationList, { ...base, items: [], loading: true, error: 'No answer.', onRetry });
    expect(status()).toBe('No answer.');
    one('button').click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    draw(ui.ConversationList, { ...base, items: [] });
    expect(document.body.textContent).toContain('No talks yet');
    expect(status()).toBe('');
  });
  test('a row says all that its icons mean', () => {
    draw(ui.ConversationList, { label: 'Talks', items: [trip], selected: 'trip' });
    expect(named('Talks').getAttribute('role')).toBe('list');
    expect(said(one('button'))).toBe(
      'Trip Muted Pinned 10:46 Lunch? You were mentioned 128 unread',
    );
    expect(one('.soroe-count').textContent).toStartWith('99+');
    expect(one('button').getAttribute('aria-current')).toBe('true');
  });
  test('who is writing comes before a draft, and a draft before the last message', () => {
    const items = [
      { id: 'a', name: 'Ada', text: 'Last', draft: 'Half', typing: true, online: true },
      { id: 'b', name: 'Ben', text: 'Last', draft: 'Half', src: 'ben.png' },
      { id: 'c', name: 'Chloé', text: 'Last', draft: '', unread: 0 },
    ];
    draw(ui.ConversationList, { label: 'Talks', items });
    expect(all('button').map(said)).toEqual([
      'Ada Online Writing…',
      'Ben Draft: Half',
      'Chloé Last',
    ]);
    expect(one('img').getAttribute('src')).toBe('ben.png');
  });
  test('a press tells the id, a row with an address is a link, and actions stand beside it', () => {
    const onSelect = mock((_id: string) => undefined);
    const items = [{ id: 'a', name: 'Ada', href: '#ada' }, trip];
    draw(ui.ConversationList, {
      label: 'Talks',
      items,
      onSelect,
      actions: (item: { name: string }) => `Menu of ${item.name}`,
    });
    one('a').click();
    one('button').click();
    expect(onSelect.mock.calls).toEqual([['a'], ['trip']]);
    expect(one('a').getAttribute('href')).toBe('#ada');
    expect(all('.soroe-actions').map((el) => el.textContent)).toEqual([
      'Menu of Ada',
      'Menu of Trip',
    ]);
  });
  test('with none, what the app says of it', () => {
    draw(ui.ConversationList, { label: 'Talks', items: [], empty: 'None yet' });
    expect([all('ul').length, document.body.textContent]).toEqual([0, 'None yet']);
  });
});

describe('reactions', () => {
  const items = [
    { emoji: '👍', label: 'Thumbs up', count: 2, mine: true, names: ['Ada', 'Aoi'] },
    { emoji: '🎉', count: 1 },
    { emoji: '❤️', count: 0 },
  ];
  test('each says how many and who, and whether the person is one of them', () => {
    draw(ui.ChatReactions, { items, onToggle: () => undefined });
    expect(all('button').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Thumbs up, 2 people: Ada and Aoi',
      '🎉, 1 person',
    ]);
    expect(all('button').map((el) => el.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
  });
  test('without onToggle they only show, and with none there is nothing', () => {
    draw(ui.ChatReactions, { items });
    expect([all('button').length, all('[role="img"]').length]).toEqual([0, 2]);
    draw(ui.ChatReactions, { items: [] });
    expect(all('span')).toEqual([]);
  });
  test('the focus goes on when the one that was pressed is taken away', async () => {
    const show = (shown: typeof items): void =>
      draw(ui.ChatMessage, {
        name: 'Ada',
        children: 'Hi',
        actions: jsx(ui.ChatReactions, { items: shown, onToggle: () => undefined }),
      });
    show(items);
    await flush(60);
    const press = (at: number): void => {
      all('button')[at]?.focus();
      all('button')[at]?.click();
    };
    press(1);
    show(items.slice(0, 1));
    await flush(60);
    expect(document.activeElement).toBe(one('button'));
    press(0);
    show([]);
    await flush(60);
    expect(document.activeElement).toBe(one('article'));
  });
  test('the button opens a few, and choosing one closes them', () => {
    const hide = mock(() => undefined);
    const onChoose = mock((_emoji: string) => undefined);
    draw(ui.ReactionButton, {
      emojis: ['👍', { emoji: '🎉', label: 'Party' }],
      onChoose,
      children: 'More',
    });
    const panel = one('[role="dialog"]');
    Object.assign(panel, { hidePopover: hide });
    expect(all('button')[0]?.getAttribute('commandfor')).toBe(panel.id);
    named('Party').click();
    expect(onChoose).toHaveBeenCalledWith('🎉');
    expect(hide).toHaveBeenCalledTimes(1);
    expect(panel.textContent).toBe('👍🎉More');
  });
});

describe('quotes and replies', () => {
  test('in a message: screen readers hear that it is a reply', () => {
    draw(ui.ChatQuote, { name: 'Ada', children: 'Lunch?', src: 'a.png' });
    expect(said(one('.soroe-main'))).toBe('Reply to Ada Lunch?');
    expect([one('.soroe-main').tagName, one('img').getAttribute('alt')]).toEqual(['DIV', '']);
  });
  test('above the field: what is replied to, and a button to cancel', () => {
    const onRemove = mock(() => undefined);
    draw(ui.ChatQuote, { name: 'Ada', children: 'Lunch?', onRemove });
    named('Cancel the reply').click();
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(one('.soroe-name').textContent).toBe('Reply to Ada');
  });
  test('with words of its own, and a press that leads to the message', () => {
    const onOpen = mock(() => undefined);
    draw(ui.ChatQuote, {
      name: 'Ada',
      label: 'Pinned',
      children: 'Lunch?',
      onOpen,
      onRemove: () => undefined,
      removeLabel: 'Unpin',
    });
    one('.soroe-main').click();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(said(one('.soroe-main'))).toBe('Pinned Lunch?');
    expect(named('Unpin').tagName).toBe('BUTTON');
  });
  test('replies that are kept apart: how many, and since when', () => {
    const onOpen = mock(() => undefined);
    draw(ui.ChatReplies, { count: 3, people: [{ name: 'Ada' }], time: '10:58', onOpen });
    one('button').click();
    expect([said(one('button')), onOpen.mock.calls.length]).toEqual(['3 replies 10:58', 1]);
    draw(ui.ChatReplies, { count: 1, onOpen });
    expect(said(one('button'))).toBe('1 reply');
  });
});

describe('between and below the messages', () => {
  test('a line with words, and what happened', () => {
    draw(ui.ChatDivider, { children: 'New', unread: true });
    expect(one('.soroe-divider').className).toContain('is-unread');
    draw(ui.ChatEvent, { children: 'Ada joined', icon: 'check' as const, time: '10:40' });
    expect(said(one('.soroe-event'))).toBe('Ada joined10:40');
    draw(ui.ChatEvent, { children: 'Ada left' });
    expect(one('.soroe-event').childElementCount).toBe(1);
  });
  test.each([
    [{ state: 'sent' }, 'Sent'],
    [{ state: 'delivered' }, 'Delivered'],
    [{ state: 'read' }, 'Read'],
    [{ state: 'read', count: 3 }, 'Read by 3'],
  ] as const)('a receipt %j', (props, text) => {
    draw(ui.ChatReceipt, { ...props });
    expect(said(one('.soroe-receipt'))).toBe(text);
  });
  test('a receipt with who has read it', () => {
    draw(ui.ChatReceipt, { state: 'read' as const, people: [{ name: 'Ada' }, { name: 'Ben' }] });
    expect(named('Read by 2').textContent).toBe('AB');
  });
  test('who is writing: said when somebody starts, not for each one more', async () => {
    const names = async (...writing: string[]): Promise<[string, string]> => {
      draw(ui.ChatTyping, { names: writing });
      await flush(60);
      return [all('.soroe-names')[0]?.textContent ?? '', one('[role="status"]').textContent];
    };
    expect(await names()).toEqual(['', '']);
    expect(await names('Ada')).toEqual(['Ada is writing', 'Ada is writing']);
    expect(await names('Ada', 'Ben')).toEqual(['Ada and Ben are writing', 'Ada is writing']);
    expect(await names('A', 'B', 'C', 'D')).toEqual(['4 people are writing', 'Ada is writing']);
    expect(await names()).toEqual(['', '']);
  });
});

describe('a message among people', () => {
  test('one that goes on hides its name from the eye only', () => {
    draw(ui.ChatMessage, { name: 'Ada', named: true, joined: true, children: 'Hi' });
    expect(one('article').className).toContain('is-joined');
    expect(all('.soroe-name')).toEqual([]);
    expect(one('article').textContent).toBe('AdaHi');
  });
  test('tools stand beside the bubble', () => {
    draw(ui.ChatMessage, { name: 'Ada', children: 'Hi', tools: 'React' });
    expect(one('.soroe-tools').previousElementSibling).toBe(one('.soroe-bubble'));
  });
});

test('the words in three languages', () => {
  const lines = [en, ja, zhHans].map((words) => [
    words.unread(3),
    words.typing('Ada', 1),
    words.typing('Ada, Ben', 2),
    words.typingMany(4),
    words.readBy(3),
    words.reacted('👍', 1),
    words.reacted('👍', 2),
    words.replyTo('Ada'),
    words.replies(1),
    words.replies(2),
  ]);
  expect(lines).toEqual([
    [
      '3 unread',
      'Ada is writing',
      'Ada, Ben are writing',
      '4 people are writing',
      'Read by 3',
      '👍, 1 person',
      '👍, 2 people',
      'Reply to Ada',
      '1 reply',
      '2 replies',
    ],
    [
      '未読 3 件',
      'Adaが入力中',
      'Ada, Benが入力中',
      '4 人が入力中',
      '既読 3',
      '👍、1 人',
      '👍、2 人',
      'Adaへの返信',
      '1 件の返信',
      '2 件の返信',
    ],
    [
      '3 条未读',
      'Ada正在输入',
      'Ada, Ben正在输入',
      '4 人正在输入',
      '3 人已读',
      '👍，1 人',
      '👍，2 人',
      '回复Ada',
      '1 条回复',
      '2 条回复',
    ],
  ]);
});
