/** Gives every step of a sequence diagram its height, going down the page. */
import type { Box } from '../canvas/geometry';
import { ASIDE, LOOP, NOTE_PAD, OVER, type Sizing } from './columns';
import type { Message, Note, Script, Step } from './script';

/** The width of the bar on a lifeline while someone works, and how far one on another is shifted. */
const BAR = 10;
const SHIFT = 5;
/** The tag of a frame with its word. */
export const TAG = { width: 50, height: 20 } as const;
const PAD = 10;
/** Around a lifeline in a frame, whose tag is beside the first one. */
const REACH = 30;
const BEFORE = TAG.width + PAD;

/** The sign where a lifeline ends. */
export const CROSS = 20;

export type Bar = { readonly id: string; readonly x: number; readonly top: number; bottom: number };
/** What a message comes from or goes to, at the side of it that is nearer. */
type Tip = { readonly id: string; readonly bar: Bar | undefined; readonly isRight: boolean };
type Sent = {
  readonly message: Message;
  readonly y: number;
  /** Where it ends: below its beginning for one to oneself. */
  readonly endY: number;
  readonly from: Tip;
  readonly to: Tip;
};
export type Frame = {
  readonly step: Extract<Step, { kind: 'open' }>;
  left: number;
  right: number;
  readonly top: number;
  bottom: number;
  /** Where what is said of it begins: beyond the first lifeline in it and the bars on that. */
  said: number;
  /** Where its further parts begin, and what is said of each. */
  readonly parts: { readonly y: number; readonly label: string }[];
};
export type Life = { top: number; bottom: number; goes: boolean };
type Staged = {
  readonly lives: ReadonlyMap<string, Life>;
  readonly bars: readonly Bar[];
  readonly sent: readonly Sent[];
  readonly notes: readonly { readonly note: Note; readonly box: Box }[];
  readonly frames: readonly Frame[];
};

/** `headHeight` is that of the boxes with the names, which begin at 0. */
export function staged(
  { players, steps }: Script,
  xs: ReadonlyMap<string, number>,
  { sizing, headHeight }: { sizing: Sizing; headHeight: number },
): Staged {
  const xOf = (id: string): number => xs.get(id) ?? 0;
  const lives = new Map<string, Life>(
    players.map(({ id }) => [id, { top: 0, bottom: 0, goes: false }]),
  );
  const [bars, sent, notes, frames]: [Bar[], Sent[], Staged['notes'][number][], Frame[]] = [
    [],
    [],
    [],
    [],
  ];
  const working = new Map<string, Bar[]>();
  const open: Frame[] = [];
  /** Those who come or go with their next message. */
  const [coming, going] = [new Set<string>(), new Set<string>()];
  let y = headHeight + 10;

  const reach = (left: number, right: number): void => {
    for (const frame of open) {
      frame.left = Math.min(frame.left, left);
      frame.right = Math.max(frame.right, right);
    }
  };
  /** Takes part here. So one does who was there before they came, or is still there after they went. */
  const seen = new Set<string>();
  const takePart = (id: string): void => {
    seen.add(id);
    coming.delete(id);
    const life = lives.get(id);
    if (life !== undefined) life.goes = false;
  };

  const reachPlayer = (id: string): void => {
    const x = xOf(id);
    for (const frame of open) {
      const before = frame.step.fill === undefined ? BEFORE : REACH;
      frame.left = Math.min(frame.left, x - before);
      frame.right = Math.max(frame.right, x + REACH);
      frame.said = Math.min(frame.said, x + BAR + SHIFT);
    }
  };
  const begin = (id: string): void => {
    takePart(id);
    const own = working.get(id) ?? [];
    const bar = { id, x: xOf(id) - BAR / 2 + own.length * SHIFT, top: y, bottom: y };
    bars.push(bar);
    working.set(id, [...own, bar]);
  };
  /** Works until here. One that never began has nothing to end. */
  const end = (id: string): void => {
    const bar = working.get(id)?.pop();
    if (bar !== undefined) bar.bottom = Math.max(y, bar.top + BAR);
  };
  const tipOf = (id: string, isRight: boolean): Tip => ({
    id,
    bar: working.get(id)?.at(-1),
    isRight,
  });

  const send = (message: Message): void => {
    const { from, to, label } = message;
    const text = sizing(label);
    const isOwn = from === to;
    const comes = !isOwn && coming.delete(to);
    takePart(from);
    takePart(to);
    y += Math.max(isOwn ? 14 : 14 + text.height, comes ? headHeight / 2 + 10 : 0);
    if (comes) {
      const life = lives.get(to);
      if (life !== undefined) life.top = Math.round(y - headHeight / 2);
    }
    const isRightwards = isOwn || xOf(from) < xOf(to);
    const start = tipOf(from, isRightwards);
    const at = y;
    if (isOwn) y += Math.max(LOOP.down, text.height);
    if (message.begins) begin(to);
    sent.push({ message, y: at, endY: y, from: start, to: tipOf(to, isOwn || !isRightwards) });
    if (message.ends) end(from);
    reachPlayer(from);
    reachPlayer(to);
    if (isOwn) reach(xOf(from), xOf(from) + LOOP.out + text.width + 2 * PAD);
    for (const id of new Set([from, to])) {
      const life = lives.get(id);
      if (life === undefined || !going.delete(id)) continue;
      while ((working.get(id)?.length ?? 0) > 0) end(id);
      // To the end of the cross
      life.bottom = y + CROSS / 2;
      life.goes = true;
    }
    if (comes) y += headHeight / 2;
  };
  const write = (note: Note): void => {
    const text = sizing(note.label);
    note.of.forEach(takePart);
    const at = note.of.map(xOf);
    const [first, last] = [Math.min(...at), Math.max(...at)];
    const least = first === last ? 0 : last - first + 2 * OVER;
    const width = Math.ceil(Math.max(text.width + 2 * NOTE_PAD, least));
    const height = Math.ceil(text.height + 2 * NOTE_PAD);
    const x =
      note.side === 'right'
        ? last + ASIDE
        : note.side === 'left'
          ? first - ASIDE - width
          : (first + last - width) / 2;
    y += 14;
    notes.push({ note, box: { x: Math.round(x), y, width, height } });
    reach(x - PAD, x + width + PAD);
    y += height;
  };
  const enclose = (step: Frame['step']): void => {
    y += 14;
    const frame = {
      step,
      left: Infinity,
      right: -Infinity,
      said: Infinity,
      top: y,
      bottom: y,
      parts: [],
    };
    frames.push(frame);
    open.push(frame);
    if (step.fill === undefined) y += TAG.height;
  };
  const closeFrame = (): void => {
    const frame = open.pop();
    if (frame === undefined) return;
    y += 14;
    frame.bottom = y;
    // One with nobody in it is still around everybody
    if (frame.left > frame.right) {
      const all = [...xs.values()];
      frame.left = Math.min(0, ...all) - BEFORE;
      frame.right = Math.max(0, ...all) + REACH;
    }
    if (frame.said === Infinity) frame.said = frame.left + BEFORE;
    const labels = [frame.step, ...frame.parts].map(({ label }) => sizing(label).width);
    if (labels.some((width) => width > 0))
      frame.right = Math.max(frame.right, frame.said + Math.max(...labels) + 2 * PAD);
    reach(frame.left - PAD, frame.right + PAD);
  };

  for (const step of steps) {
    if (step.kind === 'message') send(step);
    else if (step.kind === 'note') write(step);
    else if (step.kind === 'work') (step.begins ? begin : end)(step.id);
    else if (step.kind === 'comes') {
      if (!seen.has(step.id)) coming.add(step.id);
    } else if (step.kind === 'goes') going.add(step.id);
    else if (step.kind === 'open') enclose(step);
    else if (step.kind === 'close') closeFrame();
    else {
      y += 14;
      open.at(-1)?.parts.push({ y, label: step.label });
      y += TAG.height;
    }
  }
  y += 10;
  for (const id of working.keys()) while ((working.get(id)?.length ?? 0) > 0) end(id);
  y += 20;
  for (const life of lives.values()) if (!life.goes) life.bottom = y;
  return { lives, bars, sent, notes, frames };
}
