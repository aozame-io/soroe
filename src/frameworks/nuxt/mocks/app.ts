/**
 * `#app` / `#imports` for Nuxt components in the catalog: Vue's APIs plus Nuxt's composables.
 * The Nuxt plugin adds these imports to `.vue` files and composables automatically.
 *
 * Per story: `parameters.nuxt.route`, `.fetch`, `.state`, `.cookies`, `.runtimeConfig`, `.appConfig`.
 */
import { reactive, ref, type Ref } from 'vue';

import { action, frameworkParameters, onEnterStory, recordParam, reportAction } from '../../shared';
import { route, router, targetPath, type RouteTarget } from './route';

export {
  computed,
  defineAsyncComponent,
  defineComponent,
  h,
  inject,
  isRef,
  markRaw,
  nextTick,
  onActivated,
  onBeforeMount,
  onBeforeUnmount,
  onBeforeUpdate,
  onDeactivated,
  onErrorCaptured,
  onMounted,
  onServerPrefetch,
  onUnmounted,
  onUpdated,
  provide,
  reactive,
  readonly,
  ref,
  resolveComponent,
  shallowReactive,
  shallowReadonly,
  shallowRef,
  toRaw,
  toRef,
  toRefs,
  toValue,
  triggerRef,
  unref,
  useAttrs,
  useCssModule,
  useId,
  useModel,
  useSlots,
  useTemplateRef,
  watch,
  watchEffect,
  watchPostEffect,
  watchSyncEffect,
} from 'vue';

export {
  $fetch,
  clearNuxtData,
  refreshNuxtData,
  useAsyncData,
  useFetch,
  useLazyAsyncData,
  useLazyFetch,
  useNuxtData,
} from './data';

export function useRoute(): typeof route {
  return route;
}

export function useRouter(): typeof router {
  return router;
}

/** The router that `useRouter()` returns, for assertions in `play` (`getRouter().push.mock.calls`). */
export function getRouter(): typeof router {
  return router;
}

export function navigateTo(
  to: RouteTarget,
  options: { replace?: boolean; external?: boolean } = {},
) {
  reportAction('nuxt.navigateTo', [targetPath(to), options]);
  return options.replace === true ? router.replace(to) : router.push(to);
}

export const abortNavigation = action('nuxt.abortNavigation', (_error?: unknown) => false);

// ---- state ----

const states = new Map<string, Ref<unknown>>();
onEnterStory(() => states.clear());

/** Shared state by key. Initial values can come from `parameters.nuxt.state`. */
export function useState<T>(key: string, init?: () => T): Ref<T> {
  const existing = states.get(key);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同じキーには同じ型を入れる（Nuxt の useState と同じ約束）
  if (existing !== undefined) return existing as Ref<T>;
  const preset = recordParam(frameworkParameters('nuxt'), 'state');
  const value: unknown = Object.hasOwn(preset, key) ? preset[key] : init?.();
  const created = ref(value);
  states.set(key, created);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 上と同じ。初期値はストーリーか init が決める
  return created as Ref<T>;
}

export function clearNuxtState(keys?: string | string[]): void {
  if (keys === undefined) states.clear();
  else for (const k of Array.isArray(keys) ? keys : [keys]) states.delete(k);
}

export function useCookie<T = string | undefined>(
  name: string,
  options: { default?: () => T } = {},
): Ref<T> {
  const cookies = recordParam(frameworkParameters('nuxt'), 'cookies');
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- cookie の値の型は呼び出し側が型引数で決める
  return ref(Object.hasOwn(cookies, name) ? cookies[name] : options.default?.()) as Ref<T>;
}

// ---- config ----

export function useRuntimeConfig(): {
  public: Record<string, unknown>;
  app: Record<string, unknown>;
} & Record<string, unknown> {
  const config = recordParam(frameworkParameters('nuxt'), 'runtimeConfig');
  return reactive({ app: { baseURL: '/' }, ...config, public: recordParam(config, 'public') });
}

export function useAppConfig(): Record<string, unknown> {
  return reactive(recordParam(frameworkParameters('nuxt'), 'appConfig'));
}

// ---- head / page meta ----

type Head = { title?: string | undefined } & Record<string, unknown>;

export function useHead(head: Head): void {
  reportAction('nuxt.useHead', [head]);
  if (typeof head.title === 'string') document.title = head.title;
}
export function useHeadSafe(head: Head): void {
  useHead(head);
}

export function useSeoMeta(meta: Head): void {
  reportAction('nuxt.useSeoMeta', [meta]);
  if (typeof meta.title === 'string') document.title = meta.title;
}
export function useServerSeoMeta(meta: Head): void {
  useSeoMeta(meta);
}

export function definePageMeta(_meta: Record<string, unknown>): void {
  // Nothing to do in the catalog.
}
export function defineNuxtRouteMiddleware<T>(fn: T): T {
  return fn;
}
export function defineNuxtPlugin<T>(fn: T): T {
  return fn;
}

// ---- errors ----

export type NuxtError = Error & {
  statusCode: number;
  statusMessage?: string | undefined;
  data?: unknown;
};

export function createError(
  input: string | { statusCode?: number; statusMessage?: string; message?: string; data?: unknown },
): NuxtError {
  const opts = typeof input === 'string' ? { message: input } : input;
  return Object.assign(new Error(opts.message ?? opts.statusMessage ?? 'Error'), {
    statusCode: opts.statusCode ?? 500,
    statusMessage: opts.statusMessage,
    data: opts.data,
  });
}

const error = ref<NuxtError | undefined>(undefined);
onEnterStory(() => {
  error.value = undefined;
});

export function useError(): Ref<NuxtError | undefined> {
  return error;
}

export function showError(input: Parameters<typeof createError>[0]): NuxtError {
  error.value = createError(input);
  reportAction('nuxt.showError', [error.value.message]);
  return error.value;
}

export async function clearError(options: { redirect?: string } = {}): Promise<void> {
  error.value = undefined;
  if (options.redirect !== undefined) await navigateTo(options.redirect);
}

// ---- request / app ----

export function useRequestHeaders(): Record<string, string> {
  return {};
}

export function useRequestURL(): URL {
  return new URL(route.fullPath, globalThis.location.origin);
}

export function useRequestEvent(): undefined {
  return undefined;
}

export function onNuxtReady(fn: () => void): void {
  queueMicrotask(fn);
}

export async function callOnce(
  keyOrFn: string | (() => unknown),
  maybeFn?: () => unknown,
): Promise<void> {
  await (typeof keyOrFn === 'function' ? keyOrFn : maybeFn)?.();
}

export function useNuxtApp() {
  return {
    $router: router,
    $config: useRuntimeConfig(),
    hook: () => undefined,
    callHook: () => Promise.resolve(),
    provide: () => undefined,
    isHydrating: false,
    payload: { data: {}, state: {} },
  };
}

export const prerenderRoutes = (): void => undefined;
