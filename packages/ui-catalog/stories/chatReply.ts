/** A conversation for the stories of `Chat`, with a reply that no model writes. */
import { useEffect, useRef, useState } from '#jsx';

import { translated } from './language';

export type Message = { id: number; name: string; mine: boolean; text: string; streaming: boolean };

export const FIRST: Message[] = [
  {
    id: 1,
    name: 'You',
    mine: true,
    streaming: false,
    text: 'Which button do I use to delete a file?',
  },
  {
    id: 2,
    name: 'Soroe',
    mine: false,
    streaming: false,
    text: 'Use a Button with the danger tone, and ask once more in a dialog before the file is gone.',
  },
];
const REPLY = 'Here is a short answer that comes in piece by piece, as from a model.';

/** Stands in for a model: the reply comes a word at a time, from a timer. Nothing leaves the page. */
export function useReply(first: Message[]) {
  const [messages, setMessages] = useState(first);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const stop = (): void => {
    clearInterval(timerRef.current);
    timerRef.current = undefined;
    // A reply that was stopped before its first word is taken away
    setMessages((all) =>
      all.filter((m) => m.text !== '').map((m) => Object.assign(m, { streaming: false })),
    );
  };
  useEffect(() => () => clearInterval(timerRef.current), []);
  const send = (text: string): void => {
    const id = Date.now();
    const words = translated(REPLY).split(/(?<= )|(?<=、)/u);
    let count = 0;
    setMessages((all) => [
      ...all,
      { id, name: 'You', mine: true, streaming: false, text },
      { id: id + 1, name: 'Soroe', mine: false, streaming: true, text: '' },
    ]);
    timerRef.current = setInterval(() => {
      count += 1;
      const isDone = count >= words.length;
      setMessages((all) =>
        all.map((m) =>
          m.id === id + 1 ? { ...m, text: words.slice(0, count).join(''), streaming: !isDone } : m,
        ),
      );
      if (isDone) stop();
    }, 80);
  };
  return { messages, send, stop, isBusy: messages.some((m) => m.streaming) };
}
