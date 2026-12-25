/** The order that tracks play in: what comes next, shuffle and repeat. Nothing here plays anything. */

export type Track = {
  id: string;
  title: string;
  artist?: string;
  album?: string;
  /** The address of its cover. Without one, a note is drawn. */
  artwork?: string;
  /** How long it is, in seconds: shown in a list before the file is read. */
  duration?: number;
  /** The address of the sound. */
  src?: string;
  /** It cannot be played, such as a track that is not out yet: shown, and passed over. */
  disabled?: boolean;
};

/** `all` starts again after the last track, `one` plays the same track again. */
export type Repeat = 'off' | 'all' | 'one';

export type PlayQueue = {
  /** The ids of the tracks that can be played, in the order they play. */
  order: readonly string[];
  /** The id of the track that is playing, if there is one. */
  current: string | undefined;
  shuffle: boolean;
  repeat: Repeat;
};

/** A number from 0 up to, not with, 1: `Math.random`, or a fixed one in a test. */
export type Random = () => number;

const playable = (tracks: readonly Track[]): string[] =>
  tracks.filter((track) => track.disabled !== true).map((track) => track.id);

/** The ids in another order, each exactly once (Fisher and Yates). */
function mixed(ids: readonly string[], random: Random): string[] {
  const out = [...ids];
  // oxlint-disable-next-line no-restricted-syntax -- each swap works on what the ones before left
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.min(Math.floor(random() * (i + 1)), i);
    const held = out[i];
    const other = out[j];
    if (held !== undefined && other !== undefined) {
      out[i] = other;
      out[j] = held;
    }
  }
  return out;
}

/** With shuffle on, the track that plays stays first, and the others follow mixed. */
function ordered(
  tracks: readonly Track[],
  current: string | undefined,
  shuffle: boolean,
  random: Random,
): string[] {
  const ids = playable(tracks);
  if (!shuffle) return ids;
  const rest = mixed(
    ids.filter((id) => id !== current),
    random,
  );
  return current !== undefined && ids.includes(current) ? [current, ...rest] : rest;
}

/** A queue of all tracks that can be played. A `current` that is not one of them is none. */
export function startQueue(
  tracks: readonly Track[],
  options: { current?: string; shuffle?: boolean; repeat?: Repeat; random?: Random } = {},
): PlayQueue {
  const { shuffle = false, repeat = 'off', random = Math.random } = options;
  const current = playable(tracks).find((id) => id === options.current);
  return { order: ordered(tracks, current, shuffle, random), current, shuffle, repeat };
}

/**
 * Turns shuffle on or off. The track that plays goes on playing. On, the others are mixed after it.
 * Off, the order is that of the list again.
 */
export function withShuffle(
  queue: PlayQueue,
  tracks: readonly Track[],
  shuffle: boolean,
  random: Random = Math.random,
): PlayQueue {
  return { ...queue, shuffle, order: ordered(tracks, queue.current, shuffle, random) };
}

const placeOf = (queue: PlayQueue): number =>
  queue.current === undefined ? -1 : queue.order.indexOf(queue.current);

/**
 * The track after this one, or none at the end. When a track ends by itself, `one` gives the same
 * track again. When the user asks for the next one, `one` goes on as `all` does.
 */
export function nextIn(queue: PlayQueue, byUser: boolean): string | undefined {
  if (queue.repeat === 'one' && !byUser && queue.current !== undefined) return queue.current;
  const next = queue.order[placeOf(queue) + 1];
  return next ?? (queue.repeat === 'off' ? undefined : queue.order[0]);
}

/** The track before this one. Before the first there is the last when it repeats, else none. */
export function previousIn(queue: PlayQueue): string | undefined {
  const place = placeOf(queue);
  if (place > 0) return queue.order[place - 1];
  return queue.repeat === 'off' ? undefined : queue.order.at(-1);
}

/** What is still to come, without what repeat would bring again. */
export const upcomingIn = (queue: PlayQueue): readonly string[] =>
  queue.order.slice(placeOf(queue) + 1);

/** Puts a track right after the one that plays. It is then there once. */
export function queuedNext(queue: PlayQueue, id: string): PlayQueue {
  if (id === queue.current) return queue;
  const rest = queue.order.filter((other) => other !== id);
  const at = queue.current === undefined ? 0 : rest.indexOf(queue.current) + 1;
  return { ...queue, order: [...rest.slice(0, at), id, ...rest.slice(at)] };
}

/** Off, all, one, and off again: what one button goes through. */
export const repeatAfter = (repeat: Repeat): Repeat =>
  repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off';
