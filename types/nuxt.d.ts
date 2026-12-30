// 利用者のプロジェクトの Nuxt が持つモジュール。src/compile/frameworks/nuxt/app/ がブラウザ側で使う分だけ書く
// （nuxt はこのリポジトリに入れていない。本物は projectPlugin.ts がプロジェクトから解決する）
declare module '#app/nuxt' {
  import type { App } from 'vue';

  export type NuxtPlugin = { env?: { storybook?: boolean } };
  export type NuxtApp = {
    _id: string;
    _scope: { stop: () => void };
    _route: { sync?: () => void };
    _appConfig: Record<string, unknown>;
    isHydrating: boolean;
    hooks: { callHook: (name: string, ...args: unknown[]) => Promise<unknown> };
    runWithContext: <T>(fn: () => T) => T;
    $router: {
      currentRoute: {
        value: {
          name?: unknown;
          params: Record<string, unknown>;
          meta: Record<string, unknown>;
        };
      };
    };
  };
  export function createNuxtApp(options: { id: string; vueApp: App; payload: object }): NuxtApp;
  export function applyPlugins(nuxt: NuxtApp, plugins: NuxtPlugin[]): Promise<void>;
  export function getNuxtAppCtx(id: string): {
    set: (nuxt: NuxtApp, replace?: boolean) => void;
    unset: () => void;
    tryUse: () => NuxtApp | undefined;
  };
}
declare module '#app/components/injections' {
  export const PageRouteSymbol: symbol;
}
declare module '#app/composables/head' {
  export function useHead(head: Record<string, unknown>): unknown;
}
declare module '#build/app.config.mjs' {
  const appConfig: Record<string, unknown>;
  export default appConfig;
}
declare module '#build/css';
declare module '#build/plugins' {
  import type { NuxtPlugin } from '#app/nuxt';

  const plugins: NuxtPlugin[];
  export default plugins;
}
// readNuxt.ts が書くファイル
declare module '#build/soroe' {
  export const catalog: {
    runtimeConfig: Record<string, unknown>;
    head: Record<string, unknown>;
  };
}
declare module 'vue-router' {
  export function createMemoryHistory(base: string): object;
}
