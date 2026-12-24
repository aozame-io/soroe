/** A conversation for the stories of the assistant parts. No model writes it, and nothing leaves the page. */
import type { ChatRating } from '@soroe/ui/preact';

import { useEffect, useState } from '#jsx';

import { translated } from './language';

/** Where a reply is: it thinks, searches, asks before it adds to the calendar, then writes. */
type Phase = 'thinking' | 'searching' | 'asking' | 'writing' | 'done';
export type Reply = {
  phase: Phase;
  /** How many pieces of the phase have come in. */
  count: number;
  thought: string;
  text: string;
  /** What the person answered when it asked. */
  allowed?: boolean;
};
export type Turn = {
  id: number;
  question: string;
  /** Every reply that was written to the question. */
  replies: Reply[];
  shown: number;
  isEdited: boolean;
  rating?: ChatRating | undefined;
};

const THOUGHT =
  'The tasting is on Friday afternoon. I need teas that differ clearly, the right water for each, and a free hour in the calendar.';
const ANSWER = `Here is a plan for **Friday at 3 pm**.

1. Sencha, 70 °C, 1 minute
2. Oolong, 90 °C, 3 minutes
3. Assam, 100 °C, 4 minutes

Go from the lightest tea to the strongest, and keep water for rinsing the cups.`;
const WITHOUT = 'I left the calendar as it is. The plan itself is the same.';
const SHORTER = `**Friday at 3 pm**, three teas from light to strong: sencha, oolong, then Assam.`;
export const SOURCES = [
  {
    title: 'Water temperature for green tea',
    href: 'https://example.com/green',
    site: 'example.com',
  },
  { title: 'How long to steep oolong', href: 'https://example.org/oolong', site: 'example.org' },
];
/** How long the search takes, in pieces. */
const SEARCH = 8;

const pieces = (text: string): string[] => translated(text).split(/(?<= )|(?<=[、。，])/u);
const whole = (allowed: boolean): Reply => ({
  phase: 'done',
  count: 0,
  thought: translated(THOUGHT),
  text: translated(ANSWER),
  allowed,
});
const FIRST: Turn = {
  id: 1,
  question: 'Plan a tea tasting for Friday',
  replies: [whole(true), { ...whole(true), text: SHORTER }],
  shown: 0,
  isEdited: false,
};
const START: Reply = { phase: 'thinking', count: 0, thought: '', text: '' };

/** The reply one piece later. */
function later(reply: Reply): Reply {
  const count = reply.count + 1;
  if (reply.phase === 'thinking') {
    const all = pieces(THOUGHT);
    return count > all.length
      ? { ...reply, phase: 'searching', count: 0 }
      : { ...reply, count, thought: all.slice(0, count).join('') };
  }
  if (reply.phase === 'searching')
    return count > SEARCH ? { ...reply, phase: 'asking', count: 0 } : { ...reply, count };
  if (reply.phase === 'writing') {
    const all = pieces(ANSWER);
    const before = reply.allowed === false ? `${translated(WITHOUT)}\n\n` : '';
    return count > all.length
      ? { ...reply, phase: 'done', count: 0 }
      : { ...reply, count, text: before + all.slice(0, count).join('') };
  }
  return reply;
}

export const isComing = ({ phase }: Reply): boolean =>
  phase === 'thinking' || phase === 'searching' || phase === 'writing';
export const shownOf = (turn: Turn): Reply => turn.replies[turn.shown] ?? START;

/** Stands in for a model and for the app around it. */
export function useAssistant() {
  const [turns, setTurns] = useState([{ ...FIRST, question: translated(FIRST.question) }]);
  /** Changes the reply that shows for the last question. */
  const live = (change: (reply: Reply) => Reply): void =>
    setTurns((all) =>
      all.map((turn, at) =>
        at === all.length - 1
          ? { ...turn, replies: turn.replies.map((r, i) => (i === turn.shown ? change(r) : r)) }
          : turn,
      ),
    );
  const last = turns.at(-1);
  const isBusy = last !== undefined && isComing(shownOf(last));
  useEffect(() => {
    if (!isBusy) return undefined;
    const timer = setInterval(() => live(later), 70);
    return () => clearInterval(timer);
  }, [isBusy]);
  const change = (id: number, to: (turn: Turn) => Turn): void =>
    setTurns((all) => all.map((turn) => (turn.id === id ? to(turn) : turn)));
  return {
    turns,
    isBusy,
    /** Whether the last question waits for an answer of the person. */
    isAsking: last !== undefined && shownOf(last).phase === 'asking',
    send: (question: string): void =>
      setTurns((all) => [
        ...all,
        { id: Date.now(), question, replies: [START], shown: 0, isEdited: false },
      ]),
    stop: (): void => live((reply) => ({ ...reply, phase: 'done' })),
    answer: (allowed: boolean): void =>
      live((reply) => ({ ...reply, phase: 'writing', count: 0, allowed })),
    /** Writes one more reply to the last question, and shows it. */
    again: (id: number): void =>
      change(id, (turn) => ({
        ...turn,
        replies: [...turn.replies, START],
        shown: turn.replies.length,
      })),
    show: (id: number, shown: number): void => change(id, (turn) => ({ ...turn, shown })),
    rate: (id: number, rating: ChatRating | undefined): void =>
      change(id, (turn) => ({ ...turn, rating })),
    edit: (id: number, isEdited: boolean): void => change(id, (turn) => ({ ...turn, isEdited })),
    /** The question in new words: what came after it goes, and a new reply is written. */
    ask: (id: number, question: string): void =>
      setTurns((all) => [
        ...all.slice(
          0,
          all.findIndex((turn) => turn.id === id),
        ),
        { id, question, replies: [START], shown: 0, isEdited: false },
      ]),
  };
}
export type Assistant = ReturnType<typeof useAssistant>;

/** An address that is not of the web, as a model may write one: it must not become a link. */
export const TRAP = { title: 'Not a link', href: ['java', 'script:alert(1)'].join('') };
