/** Stand-ins for the window around what `runCode` puts inside its sandbox. */
import { afterEach, beforeEach } from 'bun:test';

export type Message = Record<string, unknown>;
export type Listener = (event: unknown) => void;

/** What the functions take from the window: put back after each test. */
const TAKEN = [
  'addEventListener',
  'postMessage',
  'parent',
  'Worker',
  'RTCPeerConnection',
  'setTimeout',
  'setInterval',
  'queueMicrotask',
  'requestAnimationFrame',
];
let kept: [string, PropertyDescriptor | undefined][] = [];
let keptConsole: Partial<Console> = {};
/** What was sent to the window around, the oldest first. */
export const sent: Message[] = [];
let listeners: Record<string, Listener[]> = {};

export const put = (name: string, value: unknown): void => {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
};
const listen = (type: string, listener: Listener): void => {
  (listeners[type] ??= []).push(listener);
};
export const fire = (type: string, event: object): void => {
  (listeners[type] ?? []).forEach((listener) => {
    listener({
      preventDefault: () => undefined,
      stopImmediatePropagation: () => undefined,
      ...event,
    });
  });
};
export const around = {
  postMessage: (data: Message) => {
    sent.push(data);
  },
};
export const kinds = (): unknown[] => sent.map(({ kind }) => kind);

export function standIn(): void {
  beforeEach(() => {
    kept = TAKEN.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    keptConsole = { ...console };
    sent.length = 0;
    listeners = {};
    put('addEventListener', listen);
    put('postMessage', around.postMessage);
  });
  afterEach(() => {
    kept.forEach(([name, descriptor]) => {
      if (descriptor === undefined) Reflect.deleteProperty(globalThis, name);
      else Object.defineProperty(globalThis, name, descriptor);
    });
    Object.assign(console, keptConsole);
    document.body.innerHTML = '';
  });
}
