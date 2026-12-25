/** The outer page of the sandbox of `runCode`, and the rules that are written into it. */
import { describe, expect, test } from 'bun:test';

import { hostInside, type Order } from '../../../packages/ui/jsx/lib/sandboxHost';
import {
  flagsOf,
  hostHtml,
  pageHead,
  policiesOf,
} from '../../../packages/ui/jsx/lib/sandboxPolicy';
import { setupDom } from '../../dom';
import { range } from '../../range';
import {
  around,
  fire,
  kinds,
  put,
  sent,
  standIn,
  type Listener,
  type Message,
} from './sandboxStand';

setupDom();
standIn();

describe('the page around it', () => {
  const setup = {
    sandbox: 'allow-scripts',
    title: 'Code',
    nonce: 'n',
    inside: 'run("</script>")',
    head: '<meta>',
  };
  const ORDER: Order = { code: '1', values: {}, maxLines: 1, html: '<p>hi' };

  test('starts a worker, passes on what it says, and ends it when it says too much', () => {
    const posted: unknown[] = [];
    const heard: Record<string, Listener> = {};
    let isEnded = false;
    put('parent', around);
    put(
      'Worker',
      class {
        addEventListener = (type: string, listener: Listener): void => {
          heard[type] = listener;
        };
        postMessage = (data: unknown): void => {
          posted.push(data);
        };
        terminate = (): void => {
          isEnded = true;
        };
      },
    );
    hostInside({ ...setup, isPage: false });
    expect(kinds()).toEqual(['hello']);
    fire('message', { data: ORDER, source: {} });
    expect(heard).toEqual({});
    fire('message', { data: ORDER, source: around });
    heard['message']?.({ data: { kind: 'here' } });
    expect(posted).toEqual([ORDER]);
    heard['error']?.({});
    range(0, 200).forEach((i) => {
      heard['message']?.({ data: i });
    });
    expect(sent).toHaveLength(1 + 101 + 1);
    expect(sent.at(-1)).toEqual({ kind: 'flood' });
    expect(isEnded).toBe(true);
  });
  test('says when no worker may start', () => {
    put('parent', around);
    put('Worker', function Refused() {
      throw new Error('SecurityError');
    });
    hostInside({ ...setup, isPage: false });
    fire('message', { data: ORDER, source: around });
    expect(kinds()).toEqual(['hello', 'blocked']);
    let onError: Listener | undefined;
    put(
      'Worker',
      class {
        addEventListener = (type: string, listener: Listener): void => {
          if (type === 'error') onError = listener;
        };
      },
    );
    fire('message', { data: ORDER, source: around });
    onError?.({});
    expect(kinds()).toEqual(['hello', 'blocked', 'blocked']);
  });
  test('puts the page in a frame, its own script first, and hears nobody else', () => {
    put('parent', around);
    hostInside({ ...setup, isPage: true });
    fire('message', { data: ORDER, source: around });
    const page = document.querySelector('iframe');
    if (page === null) throw new Error('no page');
    expect(page.getAttribute('sandbox')).toBe('allow-scripts');
    expect(page.srcdoc).toBe(
      String.raw`<!doctype html><script nonce="n">run("<\/script>")</script><meta><p>hi`,
    );
    const inner = { postMessage: (data: Message) => void inside.push(data) };
    const inside: Message[] = [];
    Object.defineProperty(page, 'contentWindow', { value: inner });
    fire('message', { data: { kind: 'line' }, source: {} });
    fire('message', { data: { kind: 'here' }, source: inner });
    expect(inside).toEqual([ORDER]);
    // Said without being asked: not passed on
    fire('message', { data: { kind: 'alive' }, source: inner });
    fire('message', { data: 'ask', source: around });
    fire('message', { data: { kind: 'alive' }, source: inner });
    fire('message', { data: { kind: 'alive' }, source: inner });
    expect(kinds()).toEqual(['hello', 'alive']);
    range(0, 200).forEach((i) => {
      fire('message', { data: i, source: inner });
    });
    expect(kinds().at(-1)).toBe('flood');
    expect(document.querySelector('iframe')).toBeNull();
  });
});

describe('what the code may do', () => {
  test('without a word: no requests, no dialogs, no windows, no downloads, and never the origin of the app', () => {
    expect(flagsOf({})).toBe('allow-scripts allow-forms');
    const [first = '', second = ''] = policiesOf({}, false, 'n');
    expect(first).toContain("default-src 'none'");
    expect(first).toContain("script-src 'nonce-n' 'unsafe-eval';");
    expect(first).toContain('connect-src data: blob:;');
    expect(first).toContain("frame-src 'none'");
    expect(first).toContain("form-action 'none'");
    // `import()` has the nonce of what calls it: this one knows none
    expect(second).toBe("script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:");
    expect(policiesOf({}, true, 'n').join(' ')).not.toContain('worker-src blob:');
  });
  test('each thing is allowed by its own name', () => {
    expect(flagsOf({ dialogs: true })).toBe('allow-scripts allow-forms allow-modals');
    expect(flagsOf({ popups: true, downloads: true })).toEndWith('allow-popups allow-downloads');
    expect(flagsOf({ dialogs: true, popups: true, downloads: true, network: true })).not.toContain(
      'same-origin',
    );
    expect(policiesOf({ network: true }, false, 'n')[0]).toContain('connect-src data: blob: *;');
    const some = policiesOf(
      { network: ['https://api.example.com', 'wss://*.example.com:8080'] },
      false,
      'n',
    );
    some.forEach((policy) => {
      expect(policy).toContain("'unsafe-eval' https://api.example.com wss://*.example.com:8080;");
    });
  });
  test('in a page no script but the code runs, unless every address is open', () => {
    const only = `content="script-src 'unsafe-eval'"`;
    expect(pageHead({})).toContain(only);
    expect(pageHead({ network: ['https://api.example.com'] })).toContain(only);
    expect(pageHead({ network: true })).toContain(`content="script-src 'unsafe-eval' *"`);
  });
  test('an address that is no origin is refused, and cannot write another rule', () => {
    const wrong = [
      '*',
      'https:',
      'example.com',
      'https://a.example/path',
      'https://a.example; script-src *',
      'https://a.example *',
      'data:',
      "'self'",
      '',
    ];
    wrong.forEach((origin) => {
      expect(() => policiesOf({ network: [origin] }, false, 'n')).toThrow(TypeError);
    });
  });
  test('the outer page has the rules before its script, a new nonce each time, and no way to end the script early', () => {
    const html = hostHtml({}, true, '</script><b>');
    expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('<script'));
    expect(html.match(/<\/script>/gu)).toHaveLength(1);
    const nonce = (text: string): string | undefined => /nonce="([\da-f]{32})"/u.exec(text)?.[1];
    expect(nonce(html)).toBeDefined();
    expect(nonce(html)).not.toBe(nonce(hostHtml({}, true, '')));
  });
});
