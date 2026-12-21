import type { Parameters } from '../../types';
import type { RequestHandler } from './index';
/**
 * Answers the preview's own `fetch` / `XMLHttpRequest` calls with the story's `parameters.msw`
 * handlers. Installed once; each story swaps the active handlers before its loaders run.
 */
import { mswConfigOf, resolveRequest, type MockOutcome, type MswConfig } from './resolve';

export type NetworkLog = (entry: {
  method: string;
  url: string;
  status: number | 'passthrough' | 'unhandled';
}) => void;

type Active = MswConfig & { used: Set<RequestHandler> };

let active: Active = { handlers: [], onUnhandledRequest: 'bypass', used: new Set() };
let log: NetworkLog = () => undefined;
// What is patched now. A test environment (happy-dom) can swap `fetch` / `XMLHttpRequest` for new
// ones between files, so the patch is checked against the current globals, not a one-time flag.
let patchedFetch: typeof fetch | undefined;
const patchedXhr = new WeakSet<object>();

function shortUrl(url: string): string {
  const u = new URL(url);
  return u.origin === globalThis.location.origin ? `${u.pathname}${u.search}` : u.href;
}

async function outcomeFor(request: Request): Promise<MockOutcome> {
  if (active.handlers.length === 0) return { type: 'unhandled' };
  const outcome = await resolveRequest(request, active.handlers, document.baseURI, active.used);
  log({
    method: request.method,
    url: shortUrl(request.url),
    status: outcome.type === 'mocked' ? outcome.response.status : outcome.type,
  });
  if (outcome.type === 'unhandled') {
    const message = `[msw] No handler for ${request.method} ${shortUrl(request.url)}`;
    if (active.onUnhandledRequest === 'error') throw new TypeError(message);
    if (active.onUnhandledRequest === 'warn') console.warn(message);
  }
  return outcome;
}

function patchFetch(): void {
  const realFetch = globalThis.fetch.bind(globalThis);
  const mockedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (active.handlers.length === 0) return realFetch(input, init);
    const request = new Request(input, init);
    const outcome = await outcomeFor(request);
    if (outcome.type !== 'mocked') return realFetch(request);
    if (outcome.response.type === 'error')
      throw new TypeError('Failed to fetch (mocked network error)');
    return outcome.response;
  };
  patchedFetch = Object.assign(mockedFetch, { preconnect: realFetch.preconnect });
  globalThis.fetch = patchedFetch;
}

type XhrRequest = { method: string; url: string; headers: Headers };

const xhrRequests = new WeakMap<XMLHttpRequest, XhrRequest>();

function defineValue(xhr: XMLHttpRequest, values: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(xhr, key, { configurable: true, get: () => value });
  }
}

async function answerXhr(xhr: XMLHttpRequest, response: Response): Promise<void> {
  const text = await response.text();
  const headerLines = [...response.headers].map(([k, v]) => `${k}: ${v}`).join('\r\n');
  let body: unknown = text;
  if (xhr.responseType === 'json') {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  } else if (xhr.responseType === 'arraybuffer') body = new TextEncoder().encode(text).buffer;
  else if (xhr.responseType === 'blob') body = new Blob([text]);
  defineValue(xhr, {
    readyState: XMLHttpRequest.DONE,
    status: response.status,
    statusText: response.statusText,
    responseURL: xhrRequests.get(xhr)?.url ?? '',
    response: body,
    responseText: xhr.responseType === '' || xhr.responseType === 'text' ? text : '',
  });
  Object.defineProperty(xhr, 'getAllResponseHeaders', {
    configurable: true,
    value: () => headerLines,
  });
  Object.defineProperty(xhr, 'getResponseHeader', {
    configurable: true,
    value: (name: string) => response.headers.get(name),
  });
  for (const type of ['readystatechange', 'load', 'loadend']) {
    xhr.dispatchEvent(new Event(type));
  }
}

function failXhr(xhr: XMLHttpRequest): void {
  defineValue(xhr, { readyState: XMLHttpRequest.DONE, status: 0 });
  for (const type of ['readystatechange', 'error', 'loadend']) xhr.dispatchEvent(new Event(type));
}

/** Patches `open` / `setRequestHeader` / `send` so axios and other XHR clients see mocked responses too. */
function patchXhr(): void {
  if (typeof XMLHttpRequest === 'undefined') return;
  const proto = XMLHttpRequest.prototype;
  if (patchedXhr.has(proto)) return;
  patchedXhr.add(proto);
  // oxlint-disable-next-line typescript/unbound-method -- 元のメソッドは Reflect.apply で必ず XHR 自身を this にして呼ぶ
  const { open, send, setRequestHeader } = proto;
  proto.open = function patchedOpen(this: XMLHttpRequest, ...args: unknown[]): void {
    const [method, url] = args;
    xhrRequests.set(this, {
      method: String(method).toUpperCase(),
      url: new URL(String(url), document.baseURI).href,
      headers: new Headers(),
    });
    Reflect.apply(open, this, args);
  };
  proto.setRequestHeader = function patchedHeader(
    this: XMLHttpRequest,
    name: string,
    value: string,
  ): void {
    xhrRequests.get(this)?.headers.set(name, value);
    Reflect.apply(setRequestHeader, this, [name, value]);
  };
  proto.send = function patchedSend(
    this: XMLHttpRequest,
    body?: Document | XMLHttpRequestBodyInit | null,
  ): void {
    const req = xhrRequests.get(this);
    if (req === undefined || active.handlers.length === 0) {
      Reflect.apply(send, this, [body]);
      return;
    }
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD' && !(body instanceof Document);
    const request = new Request(req.url, {
      method: req.method,
      headers: req.headers,
      ...(hasBody && body !== undefined ? { body } : {}),
    });
    void (async () => {
      try {
        const outcome = await outcomeFor(request);
        if (outcome.type !== 'mocked') {
          Reflect.apply(send, this, [body]);
          return;
        }
        if (outcome.response.type === 'error') failXhr(this);
        else await answerXhr(this, outcome.response);
      } catch (error) {
        console.error(error);
        failXhr(this);
      }
    })();
  };
}

/** Installs the interceptors (idempotent). `onLog` receives every request a handler answered or let through. */
export function installNetworkMocks(onLog: NetworkLog): void {
  log = onLog;
  if (globalThis.fetch !== patchedFetch) patchFetch();
  patchXhr();
}

/** Activates the handlers of the story about to render. Handlers with `once` start fresh. */
export function applyNetworkMocks(parameters: Parameters): number {
  active = { ...mswConfigOf(parameters), used: new Set() };
  return active.handlers.length;
}
