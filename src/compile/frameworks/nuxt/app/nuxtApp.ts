import { reactive, shallowReactive, type App } from 'vue';

import { PageRouteSymbol } from '#app/components/injections';
import { useHead } from '#app/composables/head';
/**
 * One Nuxt app per story, on Nuxt's own code (`createNuxtApp` and the plugins of the project and
 * its modules), as `@storybook-vue/nuxt` does. `parameters.nuxt` of the story goes on top of what
 * `nuxt.config` and `app.config` say.
 */
// oxlint-disable no-underscore-dangle -- Nuxt の API の名前（`_route`・`_scope` など）
import { applyPlugins, createNuxtApp, getNuxtAppCtx, type NuxtApp } from '#app/nuxt';
// oxlint-disable-next-line import/no-unassigned-import -- nuxt.config の `css`（読むだけで効く）
import '#build/css';
import appConfig from '#build/app.config.mjs';
import plugins from '#build/plugins';
import { catalog } from '#build/soroe';

import { isRecord } from '../../../../shared/guards';
import type { Parameters } from '../../../../shared/types';
import { recordParam, stringParam } from '../../shared';
import { $fetch } from '../mocks/data';
import { navigateTo, router as spies } from '../mocks/route';

type Values = Record<string, unknown>;

const APP_ID = 'nuxt-app';
let apps = 0;

/** `over` on top of `base`, object by object; neither is changed. */
export function merged(base: Values, over: Values): Values {
  const out: Values = { ...base };
  Object.entries(base).forEach(([key, value]) => {
    if (isRecord(value)) out[key] = merged(value, {});
  });
  Object.entries(over).forEach(([key, value]) => {
    const below = out[key];
    out[key] = isRecord(value) ? merged(isRecord(below) ? below : {}, value) : value;
  });
  return out;
}

const query = (value: Values): string => {
  const pairs = Object.entries(value).flatMap(([k, v]) =>
    (Array.isArray(v) ? v : [v]).map((x): [string, string] => [k, String(x)]),
  );
  return new URLSearchParams(pairs).toString();
};

/** Where the story is: `parameters.nuxt.route`. */
function location(route: Values): string {
  // Always with a `?`: without one, Nuxt's router adds the query of the catalog's own page
  return `${stringParam(route, 'path') ?? '/'}?${query(recordParam(route, 'query'))}${stringParam(route, 'hash') ?? ''}`;
}

/** Names and params that the project's pages do not give for the path are taken from the story. */
function completeRoute(nuxt: NuxtApp, route: Values): void {
  const { currentRoute } = nuxt.$router;
  const now = currentRoute.value;
  currentRoute.value = {
    ...now,
    name: stringParam(route, 'name') ?? now.name,
    params: { ...now.params, ...recordParam(route, 'params') },
    meta: { ...now.meta, ...recordParam(route, 'meta') },
  };
  nuxt._route.sync?.();
}

// `#build/fetch` and modules look here
Reflect.set(globalThis, '$fetch', $fetch);

/** Mount one at a time: Nuxt keeps the app being set up in a global. */
let queue: Promise<unknown> = Promise.resolve();

async function boot(vueApp: App, parameters: Parameters): Promise<NuxtApp> {
  const own: unknown = parameters['nuxt'];
  const params = isRecord(own) ? own : {};
  const route = recordParam(params, 'route');
  const config = reactive(merged(catalog.runtimeConfig, recordParam(params, 'runtimeConfig')));
  Reflect.set(globalThis, '__NUXT__', { config });
  apps += 1;
  const state: Values = Object.fromEntries(
    Object.entries(recordParam(params, 'state')).map(([k, v]): [string, unknown] => [`$s${k}`, v]),
  );
  const nuxt = createNuxtApp({
    id: `${APP_ID}-${apps}`,
    vueApp,
    payload: shallowReactive({
      config,
      path: location(route),
      serverRendered: false,
      data: shallowReactive({}),
      state: reactive(merged({}, state)),
      once: new Set(),
      _errors: shallowReactive({}),
    }),
  });
  // `useNuxtApp()` outside a component asks for the app under its usual name
  const { runWithContext } = nuxt;
  nuxt.runWithContext = (fn) => {
    getNuxtAppCtx(APP_ID).set(nuxt, true);
    return runWithContext(fn);
  };
  await nuxt.runWithContext(async () => {
    // Before the plugins, which may read it
    nuxt._appConfig = reactive(merged(appConfig, recordParam(params, 'appConfig')));
    // `env.storybook: false` is how a plugin opts out of Storybook
    await applyPlugins(
      nuxt,
      plugins.filter((p) => p.env?.storybook !== false),
    );
  });
  await nuxt.hooks.callHook('app:created', vueApp);
  completeRoute(nuxt, route);
  // From here on the story stays where it is, and the calls show in the Actions panel
  (['push', 'replace', 'back', 'forward', 'go'] as const).forEach((name) => {
    Reflect.set(nuxt.$router, name, spies[name]);
  });
  vueApp.provide(PageRouteSymbol, nuxt._route);
  void nuxt.runWithContext(() => useHead(catalog.head));
  await nuxt.hooks.callHook('app:beforeMount', vueApp);
  return nuxt;
}

/**
 * A link to another site would leave the catalog: the click goes to `navigateTo`'s log instead,
 * unless it opens another window.
 */
function onLinkClick(event: MouseEvent): void {
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(anchor instanceof HTMLAnchorElement) || anchor.origin === globalThis.location.origin)
    return;
  if (!/^https?:$/u.test(anchor.protocol) || !['', '_self'].includes(anchor.target)) return;
  event.preventDefault();
  void navigateTo(anchor.href, { external: true });
}

/** Sets up a story's Vue app before it is mounted; the result says what to do afterwards. */
export async function setupNuxtApp(
  vueApp: App,
  el: HTMLElement,
  parameters: Parameters,
): Promise<{ mounted: () => void; unmounted: () => void }> {
  const turn = queue;
  const booting = (async () => {
    await turn;
    return boot(vueApp, parameters);
  })();
  queue = Promise.allSettled([booting]);
  const nuxt = await booting;
  return {
    mounted: () => {
      el.addEventListener('click', onLinkClick, true);
      nuxt.isHydrating = false;
      void nuxt.hooks.callHook('app:mounted', vueApp);
      void nuxt.hooks.callHook('app:suspense:resolve', undefined);
    },
    unmounted: () => {
      el.removeEventListener('click', onLinkClick, true);
      nuxt._scope.stop();
      [APP_ID, nuxt._id].forEach((id) => {
        const context = getNuxtAppCtx(id);
        if (context.tryUse() === nuxt) context.unset();
      });
    },
  };
}
