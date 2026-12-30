/**
 * Data fetching for Nuxt components in the catalog. Responses come from the story:
 *
 * ```ts
 * parameters: { nuxt: { fetch: { '/api/products': [{ id: 1, name: 'Mug' }] } } }
 * ```
 *
 * `useFetch` / `$fetch` look up the URL (without the query string when there is no exact match).
 * A missing URL is an error, so a story never calls a real API by accident.
 */
import { ref, shallowRef, type Ref } from 'vue';

import { isRecord } from '../../../../shared/guards';
import { action, frameworkParameters, onEnterStory, recordParam } from '../../shared';

function mocked(url: string): { found: boolean; value: unknown } {
  const table = recordParam(frameworkParameters('nuxt'), 'fetch');
  if (Object.hasOwn(table, url)) return { found: true, value: table[url] };
  const bare = url.split('?')[0] ?? url;
  if (Object.hasOwn(table, bare)) return { found: true, value: table[bare] };
  return { found: false, value: undefined };
}

const logFetch = action<[url: string, options?: unknown]>('nuxt.$fetch');

function withQuery(url: string, query: Record<string, unknown> | undefined): string {
  if (query === undefined) return url;
  const search = new URLSearchParams(
    Object.entries(query)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]): [string, string] => [k, String(v)]),
  ).toString();
  return search === '' ? url : `${url}?${search}`;
}

type RequestOptions = { baseURL?: string; query?: unknown; params?: unknown };

function request(url: string, options: RequestOptions = {}): Promise<unknown> {
  const { baseURL, query, params } = options;
  const base = baseURL === undefined || baseURL === '/' ? '' : baseURL.replace(/\/$/u, '');
  const search = query ?? params;
  const target = withQuery(
    base === '' || /^[a-z]+:/iu.test(url) ? url : `${base}/${url.replace(/^\//u, '')}`,
    isRecord(search) ? search : undefined,
  );
  logFetch(target, options);
  const { found, value } = mocked(target);
  if (!found)
    return Promise.reject(
      new Error(`nuxt: no mocked response for ${target} (parameters.nuxt.fetch)`),
    );
  return Promise.resolve(structuredClone(value));
}

/** Nuxt's `$fetch` (ofetch), with `.raw()` and `.create()`, answering from the story. */
export const $fetch = Object.assign(
  <T = unknown>(url: string, options?: RequestOptions): Promise<T> =>
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 呼び出し側が型引数で決める応答の型。中身はストーリーの parameters が持つ
    request(url, options) as Promise<T>,
  {
    raw: async (url: string, options?: RequestOptions) => ({
      _data: await request(url, options),
      ok: true,
      status: 200,
      headers: new Headers(),
    }),
    create: (defaults: RequestOptions) =>
      Object.assign(
        (url: string, options?: RequestOptions) => request(url, { ...defaults, ...options }),
        {
          raw: (url: string, options?: RequestOptions): Promise<unknown> =>
            $fetch.raw(url, { ...defaults, ...options }),
          create: (more: RequestOptions): unknown => $fetch.create({ ...defaults, ...more }),
        },
      ),
  },
);

export type AsyncData<T> = {
  data: Ref<T | undefined>;
  pending: Ref<boolean>;
  status: Ref<'idle' | 'pending' | 'success' | 'error'>;
  error: Ref<Error | undefined>;
  refresh: () => Promise<void>;
  execute: () => Promise<void>;
  clear: () => void;
};

const cache = new Map<string, unknown>();
onEnterStory(() => cache.clear());

/** The object is also awaitable, like Nuxt's (`const { data } = await useAsyncData(...)`). */
export function useAsyncData<T>(
  keyOrHandler: string | (() => Promise<T>),
  maybeHandler?: () => Promise<T>,
  options: { default?: () => T; transform?: (v: T) => T } = {},
): AsyncData<T> & PromiseLike<AsyncData<T>> {
  const handler = typeof keyOrHandler === 'function' ? keyOrHandler : maybeHandler;
  const data = shallowRef<T | undefined>(options.default?.());
  const pending = ref(true);
  const status = ref<'idle' | 'pending' | 'success' | 'error'>('pending');
  const error = shallowRef<Error | undefined>(undefined);
  const execute = async (): Promise<void> => {
    pending.value = true;
    status.value = 'pending';
    try {
      const value = handler === undefined ? undefined : await handler();
      data.value =
        value === undefined || options.transform === undefined ? value : options.transform(value);
      if (typeof keyOrHandler === 'string') cache.set(keyOrHandler, data.value);
      status.value = 'success';
    } catch (error_) {
      error.value = error_ instanceof Error ? error_ : new Error(String(error_));
      status.value = 'error';
    } finally {
      pending.value = false;
    }
  };
  const result: AsyncData<T> = {
    data,
    pending,
    status,
    error,
    refresh: execute,
    execute,
    clear: () => {
      data.value = undefined;
      status.value = 'idle';
    },
  };
  const done = (async () => {
    await execute();
    return result;
  })();
  // Nuxt's return value is both the refs and a promise of them (`await useFetch(...)`)
  // oxlint-disable-next-line unicorn/no-thenable, promise/prefer-await-to-then -- Nuxt の useAsyncData と同じく await できる形にする
  return { ...result, then: (ok, fail) => done.then(ok, fail) };
}

export function useLazyAsyncData<T>(
  keyOrHandler: string | (() => Promise<T>),
  maybeHandler?: () => Promise<T>,
): AsyncData<T> & PromiseLike<AsyncData<T>> {
  return useAsyncData(keyOrHandler, maybeHandler);
}

type FetchOptions<T> = {
  query?: Record<string, unknown>;
  transform?: (v: T) => T;
  default?: () => T;
};

export function useFetch<T = unknown>(
  url: string | (() => string),
  options: FetchOptions<T> = {},
): AsyncData<T> & PromiseLike<AsyncData<T>> {
  const target = () => withQuery(typeof url === 'function' ? url() : url, options.query);
  return useAsyncData<T>(target(), () => $fetch<T>(target()), options);
}

export function useLazyFetch<T = unknown>(
  url: string | (() => string),
  options: FetchOptions<T> = {},
): AsyncData<T> & PromiseLike<AsyncData<T>> {
  return useFetch(url, options);
}

export function useNuxtData<T = unknown>(key: string): { data: Ref<T | undefined> } {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- useAsyncData が同じキーで入れた値。型は呼び出し側が決める
  return { data: shallowRef(cache.get(key) as T | undefined) };
}

export const refreshNuxtData = action('nuxt.refreshNuxtData', (_keys?: string | string[]) =>
  Promise.resolve(),
);
export const clearNuxtData = action<[keys?: string | string[]]>('nuxt.clearNuxtData');
