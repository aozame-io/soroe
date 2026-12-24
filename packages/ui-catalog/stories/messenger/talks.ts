/** The conversations of the messaging screen, and what can be done with them. Nothing leaves the page. */
import type { Conversation, Reaction } from '@soroe/ui/preact';

import { useEffect, useRef, useState } from '#jsx';

export const ME = 'Aoi Tanaka';

export type Message = {
  id: string;
  /** Who wrote it. */
  name: string;
  text: string;
  /** Messages of one day stand below one line with it. */
  day: string;
  time: string;
  /** Not a message, but something that happened. */
  event?: true;
  reactions?: readonly Reaction[];
  /** The `id` of the message it replies to. */
  replyTo?: string;
  state?: 'sent' | 'delivered' | 'read';
};

export type Talk = Conversation & {
  /** Who is in it, without the person at the screen. */
  members: readonly string[];
  messages: readonly Message[];
  /** The `id` of the first message that had not been read when it was opened. */
  newFrom?: string;
  pinnedMessage?: string;
};

const message = (id: string, name: string, time: string, text: string, day = 'Today'): Message => ({
  id,
  name,
  time,
  text,
  day,
});

const FIRST: readonly Talk[] = [
  {
    id: 'trip',
    name: 'Trip to Kyoto',
    group: true,
    pinned: true,
    time: '10:46',
    members: ['Ben Okafor', 'Chloé Martin'],
    pinnedMessage: 't1',
    newFrom: 't5',
    messages: [
      {
        ...message('t1', 'Ben Okafor', '18:20', 'We meet at the station at 8:30.', 'Yesterday'),
        reactions: [{ emoji: '👍', count: 2, mine: true, names: ['Chloé Martin', ME] }],
      },
      { ...message('t2', 'Chloé Martin', '18:24', 'Chloé added Aoi', 'Yesterday'), event: true },
      message('t3', 'Chloé Martin', '10:38', 'The tickets are here: https://example.com/tickets'),
      message('t4', 'Chloé Martin', '10:38', 'Two seats are by the window.'),
      {
        ...message('t5', 'Ben Okafor', '10:45', 'I will take the early train with my bike.'),
        replyTo: 't3',
      },
      message('t6', 'Ben Okafor', '10:46', '@Aoi Tanaka can you book the lunch?'),
    ],
  },
  {
    id: 'chloe',
    name: 'Chloé Martin',
    online: true,
    draft: 'Shall we',
    time: '9:12',
    members: ['Chloé Martin'],
    messages: [
      message('c1', 'Chloé Martin', '9:10', 'Did you see the photos?'),
      { ...message('c2', ME, '9:12', 'Yes, they are lovely!'), state: 'read' },
    ],
  },
  {
    id: 'team',
    name: 'Design team',
    group: true,
    muted: true,
    unread: 128,
    time: 'Yesterday',
    members: ['Ben Okafor', 'Dana Kim'],
    messages: [message('d1', 'Dana Kim', '16:02', 'The new icons are in.', 'Yesterday')],
  },
  {
    id: 'dana',
    name: 'Dana Kim',
    unread: 1,
    mentioned: true,
    time: 'Monday',
    members: ['Dana Kim'],
    messages: [message('k1', 'Dana Kim', '11:30', '@Aoi Tanaka see you on Thursday.', 'Monday')],
  },
];

const ANSWER = 'Sounds good!';

/** Puts the reaction of the person at the screen there, or takes it back. */
export function toggled(reactions: readonly Reaction[], emoji: string): readonly Reaction[] {
  const had = reactions.find((item) => item.emoji === emoji);
  if (had === undefined) return [...reactions, { emoji, count: 1, mine: true, names: [ME] }];
  const isMine = had.mine === true;
  const others = (had.names ?? []).filter((name) => name !== ME);
  const next: Reaction = {
    ...had,
    mine: !isMine,
    count: had.count + (isMine ? -1 : 1),
    names: isMine ? others : [...others, ME],
  };
  return reactions.map((item) => (item === had ? next : item));
}

export function useTalks() {
  const [talks, setTalks] = useState(FIRST);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timersRef.current.forEach(clearTimeout), []);
  const later = (ms: number, run: () => void): void => {
    timersRef.current.push(setTimeout(run, ms));
  };
  const change = (id: string, next: (talk: Talk) => Partial<Talk>): void =>
    setTalks((all) => all.map((talk) => (talk.id === id ? { ...talk, ...next(talk) } : talk)));
  const changeMessage = (talk: string, id: string, next: (had: Message) => Partial<Message>) =>
    change(talk, ({ messages }) => ({
      messages: messages.map((had) => (had.id === id ? { ...had, ...next(had) } : had)),
    }));

  /** Stands in for the server and the others: the message gets there, is read, and is answered. */
  const send = (talk: Talk, text: string, replyTo?: string): void => {
    const id = `m${String(Date.now())}`;
    const [other = ''] = talk.members;
    const mine: Message = {
      ...message(id, ME, 'Now', text),
      state: 'sent',
      ...(replyTo === undefined ? {} : { replyTo }),
    };
    change(talk.id, ({ messages }) => ({ messages: [...messages, mine], time: 'Now', draft: '' }));
    later(600, () => changeMessage(talk.id, id, () => ({ state: 'delivered' })));
    later(1400, () => {
      changeMessage(talk.id, id, () => ({ state: 'read' }));
      change(talk.id, () => ({ typing: true }));
    });
    later(3200, () =>
      change(talk.id, ({ messages }) => ({
        typing: false,
        messages: [...messages, message(`${id}-answer`, other, 'Now', ANSWER)],
      })),
    );
  };
  return {
    talks,
    send,
    open: (id: string) => change(id, () => ({ unread: 0, mentioned: false })),
    change,
    react: (talk: string, id: string, emoji: string) =>
      changeMessage(talk, id, ({ reactions = [] }) => ({ reactions: toggled(reactions, emoji) })),
    remove: (talk: string, id: string) =>
      change(talk, ({ messages }) => ({ messages: messages.filter((had) => had.id !== id) })),
  };
}
