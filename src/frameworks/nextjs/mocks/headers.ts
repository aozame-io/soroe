/**
 * `next/headers` for server components rendered in the catalog. Values come from the story:
 *
 * ```ts
 * parameters: { nextjs: { headers: { 'accept-language': 'ja' }, cookies: { theme: 'dark' } } }
 * ```
 */
import { action, frameworkParameters, recordParam } from '../../shared';

type Cookie = { name: string; value: string };

function strings(key: string): Record<string, string> {
  const entries = Object.entries(recordParam(frameworkParameters('nextjs'), key));
  return Object.fromEntries(entries.map(([k, v]) => [k, String(v)]));
}

const setCookie = action<[...args: unknown[]]>('nextHeaders.cookies.set');
const deleteCookie = action<[name: string]>('nextHeaders.cookies.delete');

const toCookie = ([name, value]: [string, string]): Cookie => ({ name, value });

function cookieStore() {
  const jar = new Map(Object.entries(strings('cookies')));
  return {
    get: (name: string): Cookie | undefined => {
      const value = jar.get(name);
      return value === undefined ? undefined : { name, value };
    },
    getAll: (name?: string): Cookie[] =>
      [...jar].filter(([k]) => name === undefined || k === name).map((e) => toCookie(e)),
    has: (name: string): boolean => jar.has(name),
    set: (...args: unknown[]): void => {
      const [name, value] = args;
      if (typeof name === 'string') jar.set(name, String(value));
      setCookie(...args);
    },
    delete: (name: string): void => {
      jar.delete(name);
      deleteCookie(name);
    },
    get size(): number {
      return jar.size;
    },
    toString: (): string => [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
  };
}

export function cookies(): Promise<ReturnType<typeof cookieStore>> {
  return Promise.resolve(cookieStore());
}

export function headers(): Promise<Headers> {
  return Promise.resolve(new Headers(strings('headers')));
}

export function draftMode(): Promise<{
  isEnabled: boolean;
  enable: () => void;
  disable: () => void;
}> {
  const params = frameworkParameters('nextjs');
  return Promise.resolve({
    isEnabled: params['draftMode'] === true,
    enable: action<[]>('nextHeaders.draftMode.enable'),
    disable: action<[]>('nextHeaders.draftMode.disable'),
  });
}
