/** postMessage protocol between the manager (parent) and preview (iframe). Both are served from one origin. */
import { isRecord } from '../guards';
import type { ArgTypes, Args, Globals, GlobalType, Parameters } from '../types';

const CHANNEL = 'web-catalog';

export type ViewMode = 'story' | 'docs';

export type ToPreview =
  | { type: 'selectStory'; id: string; viewMode: ViewMode; args?: Args; globals?: Globals }
  | { type: 'updateArgs'; args: Args }
  | { type: 'resetArgs'; keys?: string[] }
  | { type: 'setGlobals'; globals: Globals }
  | { type: 'rerun' };

export type PlayStatus = 'running' | 'passed' | 'failed';

export type PlayStep = {
  label: string;
  status: PlayStatus;
  ms?: number;
  error?: string;
};

export type ToManager =
  | { type: 'previewReady'; globalTypes: Record<string, GlobalType>; initialGlobals: Globals }
  | {
      type: 'storyPrepared';
      id: string;
      args: Args;
      initialArgs: Args;
      argTypes: ArgTypes;
      parameters: Parameters;
      source?: string;
    }
  | { type: 'storyRendered'; id: string; ms: number }
  | { type: 'storyError'; id: string; message: string; stack?: string }
  | { type: 'docsRendered'; id: string }
  | { type: 'action'; id: string; name: string; args: unknown[]; time: number }
  | { type: 'playStatus'; id: string; status: PlayStatus; steps: PlayStep[]; error?: string }
  | { type: 'argsUpdated'; id: string; args: Args; source?: string }
  | { type: 'navigate'; id: string }
  | { type: 'shortcut'; key: string; shift: boolean; alt: boolean; meta: boolean };

const TO_PREVIEW = new Set(['selectStory', 'updateArgs', 'resetArgs', 'setGlobals', 'rerun']);
const TO_MANAGER = new Set([
  'previewReady',
  'storyPrepared',
  'storyRendered',
  'storyError',
  'docsRendered',
  'action',
  'playStatus',
  'argsUpdated',
  'navigate',
  'shortcut',
]);

function isChannelMessage(data: unknown, types: Set<string>): boolean {
  return (
    isRecord(data) &&
    data[CHANNEL] === true &&
    typeof data['type'] === 'string' &&
    types.has(data['type'])
  );
}

/** Messages come only from our own manager/preview on the same origin (checked in `listen`). */
function isToPreview(data: unknown): data is ToPreview {
  return isChannelMessage(data, TO_PREVIEW);
}

function isToManager(data: unknown): data is ToManager {
  return isChannelMessage(data, TO_MANAGER);
}

export function send(target: Window, msg: ToPreview | ToManager): void {
  target.postMessage({ [CHANNEL]: true, ...msg }, globalThis.location.origin);
}

function listenFor<T>(
  guard: (data: unknown) => data is T,
  handler: (msg: T, ev: MessageEvent) => void,
): () => void {
  const fn = (ev: MessageEvent) => {
    if (ev.origin !== globalThis.location.origin) return;
    const data: unknown = ev.data;
    if (guard(data)) handler(data, ev);
  };
  globalThis.addEventListener('message', fn);
  return () => globalThis.removeEventListener('message', fn);
}

export function listenToManager(handler: (msg: ToPreview, ev: MessageEvent) => void): () => void {
  return listenFor(isToPreview, handler);
}

export function listenToPreview(handler: (msg: ToManager, ev: MessageEvent) => void): () => void {
  return listenFor(isToManager, handler);
}
