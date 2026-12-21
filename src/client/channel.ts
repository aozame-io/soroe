/** postMessage protocol between the manager (parent) and preview (iframe). */
import type { ArgTypes, Args, Globals, GlobalType, Parameters } from '../types';

export const CHANNEL = 'web-catalog';

export type ToPreview =
  | { type: 'selectStory'; id: string; viewMode: 'story' | 'docs'; args?: Args; globals?: Globals }
  | { type: 'updateArgs'; args: Args }
  | { type: 'resetArgs'; keys?: string[] }
  | { type: 'setGlobals'; globals: Globals }
  | { type: 'rerun' };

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
  | {
      type: 'playStatus';
      id: string;
      status: 'running' | 'passed' | 'failed';
      steps: PlayStep[];
      error?: string;
    }
  | { type: 'argsUpdated'; id: string; args: Args; source?: string }
  | { type: 'navigate'; id: string }
  | { type: 'shortcut'; key: string; shift: boolean; alt: boolean; meta: boolean };

export type PlayStep = {
  label: string;
  status: 'running' | 'passed' | 'failed';
  ms?: number;
  error?: string;
}

export function send(target: Window, msg: ToPreview | ToManager, origin = '*') {
  target.postMessage({ [CHANNEL]: true, ...msg }, origin);
}

export function listen<T extends { type: string }>(
  handler: (msg: T, ev: MessageEvent) => void,
): () => void {
  const fn = (ev: MessageEvent) => {
    if (ev.data?.[CHANNEL]) handler(ev.data as T, ev);
  };
  window.addEventListener('message', fn);
  return () => window.removeEventListener('message', fn);
}

/** Make a value safe for structured clone / JSON (strip functions, DOM nodes, cycles, React elements). */
export function serializable(value: unknown, depth = 0, seen = new WeakSet()): unknown {
  if (value === null || value === undefined) return value;
  const t = typeof value;
  if (t === 'string' || t === 'number' || t === 'boolean') return value;
  if (t === 'bigint') return `${value}n`;
  if (t === 'function') return { __fn: (value as Function).name || 'anonymous' };
  if (t === 'symbol') return String(value);
  if (value instanceof Date) return value;
  if (typeof Event !== 'undefined' && value instanceof Event) return describeEvent(value);
  if (typeof Node !== 'undefined' && value instanceof Node)
    return `<${(value as Element).tagName?.toLowerCase() ?? value.nodeName}>`;
  const obj = value as Record<string, any>;
  if (obj.nativeEvent && typeof Event !== 'undefined' && obj.nativeEvent instanceof Event)
    return describeEvent(obj.nativeEvent);
  if (obj.$$typeof)
    return {
      __element:
        typeof obj.type === 'string'
          ? obj.type
          : (obj.type?.displayName ?? obj.type?.name ?? 'Element'),
    };
  if (seen.has(obj)) return '[Circular]';
  if (depth > 6) return '[…]';
  seen.add(obj);
  if (Array.isArray(obj)) return obj.slice(0, 100).map((v) => serializable(v, depth + 1, seen));
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(obj).slice(0, 100)) out[k] = serializable(obj[k], depth + 1, seen);
  return out;
}

function describeEvent(e: Event) {
  const target = e.target as HTMLInputElement | null;
  const out: Record<string, unknown> = { __event: e.type };
  if (target && 'tagName' in target)
    out.target = target.tagName.toLowerCase() + (target.id ? `#${target.id}` : '');
  if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName ?? ''))
    out.value = target.type === 'checkbox' ? target.checked : target.value;
  if (typeof CustomEvent !== 'undefined' && e instanceof CustomEvent)
    out.detail = serializable(e.detail, 1);
  if ('key' in e) out.key = (e as KeyboardEvent).key;
  return out;
}
