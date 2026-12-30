/** The addon's half in the search window: how it asks its worker, and what it does with the answers. */
import { afterAll, beforeEach, expect, test } from 'bun:test';
import { join } from 'node:path';

import type { Answer, Ask } from '../../../packages/addon-semantic-search/src/shared';
import { registry } from '../../../src/ui/manager/registry';
import { setupDom } from '../../support/dom';

setupDom();

const LOGIN = { kind: 'component', id: 'forms-login', name: 'Login', text: '' } as const;

/** Stands in for the browser's: takes the questions, and answers when the test says so. */
class FakeWorker {
  static all: FakeWorker[] = [];
  asked: Ask[] = [];
  isStopped = false;
  private readonly listeners = new Map<string, (event: object) => void>();
  readonly url: string;
  constructor(url: URL) {
    this.url = url.href;
    FakeWorker.all.push(this);
  }
  addEventListener(type: string, listener: (event: object) => void): void {
    this.listeners.set(type, listener);
  }
  postMessage(ask: Ask): void {
    this.asked.push(ask);
  }
  terminate(): void {
    this.isStopped = true;
  }
  answer(data: Answer): void {
    this.listeners.get('message')?.({ data });
  }
  fail(message: string): void {
    this.listeners.get('error')?.({ message });
  }
}

const MANAGER = join(import.meta.dir, '../../../packages/addon-semantic-search/src/manager.ts');
let loads = 0;
const original = globalThis.Worker;
Object.assign(globalThis, { Worker: FakeWorker });
afterAll(() => {
  Object.assign(globalThis, { Worker: original });
});
const setConnection = (connection: unknown): void => {
  Object.defineProperty(navigator, 'connection', { value: connection, configurable: true });
};

/** The addon as the page of a reader with this connection loads it. */
async function sourceFor(
  connection: unknown,
): Promise<ReturnType<typeof registry>['searchSource']> {
  setConnection(connection);
  registry().searchSource = undefined;
  loads += 1;
  await import(`${MANAGER}?${loads}`);
  return registry().searchSource;
}
beforeEach(() => {
  FakeWorker.all = [];
});

test('a reader who saves data, or is on a slow line, never gets the source', async () => {
  expect(await sourceFor({ saveData: true })).toBeUndefined();
  expect(await sourceFor({ effectiveType: 'slow-2g' })).toBeUndefined();
  expect(await sourceFor({ saveData: false, effectiveType: '4g' })).toBeDefined();
  // Safari and Firefox do not tell
  expect(await sourceFor(undefined)).toBeDefined();
});

test('starts its worker with the first question, and gives each answer to who asked', async () => {
  const source = await sourceFor(undefined);
  expect(FakeWorker.all).toHaveLength(0);
  const early = source?.find('a form');
  const late = source?.find('a form to sign in');
  const [worker] = FakeWorker.all;
  expect(FakeWorker.all).toHaveLength(1);
  expect(worker?.url).toBe('http://localhost:6006/soroe-search/worker.js');
  expect(worker?.asked.map(({ query }) => query)).toEqual(['a form', 'a form to sign in']);
  worker?.answer({ id: 2, findings: [LOGIN] });
  expect(await late).toEqual([LOGIN]);
  // The worker skips what was typed over, and nobody waits for it
  expect(Bun.peek.status(early as Promise<unknown>)).toBe('pending');
});

test('a failure and a changed catalog stop the worker; the next question starts a new one', async () => {
  const source = await sourceFor(undefined);
  const failed = source?.find('one');
  FakeWorker.all[0]?.answer({ id: 1, error: 'no files' });
  await expect(failed).rejects.toThrow('no files');
  expect(FakeWorker.all[0]?.isStopped).toBe(true);

  const broken = source?.find('two');
  FakeWorker.all[1]?.fail('no such script');
  await expect(broken).rejects.toThrow('no such script');

  const stale = source?.find('three');
  source?.refresh?.();
  await expect(stale).rejects.toThrow('the catalog changed');
  expect(FakeWorker.all.map(({ isStopped }) => isStopped)).toEqual([true, true, true]);
});

test('its texts are in the language of the page, and words that stand in a title come first', async () => {
  const source = await sourceFor(undefined);
  expect(source?.title()).toBe('Near in meaning');
  document.documentElement.lang = 'ja';
  expect(source?.title()).toBe('意味の近いもの');
  document.documentElement.lang = 'zh-CN';
  expect(source?.loading()).toBe('正在准备…');
  document.documentElement.lang = 'en';
  expect(source?.isFirst('a form to sign in', ['Button'])).toBe(true);
  expect(source?.isFirst('button', ['Button'])).toBe(false);
});
