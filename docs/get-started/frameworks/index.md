# Frameworks

A **renderer** turns what a story returns into DOM on the canvas. Soroe ships one for each of
these libraries, and re-renders with new args without remounting, so a component keeps its state
when you change a control.

| Renderer      | `renderer` | Story files return                                       | Page                               |
| ------------- | ---------- | -------------------------------------------------------- | ---------------------------------- |
| React 18 / 19 | `react`    | React elements                                           | [React](./react.md)                |
| Preact 10+    | `preact`   | Preact elements                                          | [Preact](./preact.md)              |
| Vue 3         | `vue`      | components, VNodes or `{ components, template }` objects | [Vue](./vue.md)                    |
| Svelte 5      | `svelte`   | components or `{ Component, props }`                     | [Svelte](./svelte.md)              |
| Lit 3         | `lit`      | `html` templates, or a tag name as `component`           | [Lit](./lit.md)                    |
| Angular 20+   | `angular`  | `{ props, template }` objects, or nothing but args       | [Angular](./angular.md)            |
| hono/jsx      | `hono`     | `hono/jsx/dom` elements                                  | [hono/jsx](./hono.md)              |
| No framework  | `vanilla`  | HTML strings, DOM nodes, Web Components, mount functions | [HTML & Web Components](./html.md) |

`init` and the dev server pick the renderer from your `package.json` (React, then Preact, Vue,
Svelte, Lit, Angular and hono). Set it explicitly in `soroe.config.ts` when a project has more than
one of them:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'react' });
```

## Meta-frameworks

For components written for an application framework, a preset adds the renderer, the module mocks
(router, headers, images...) and the path aliases that framework uses. The framework itself is not
started.

| Framework                | Preset                         | Page                                             |
| ------------------------ | ------------------------------ | ------------------------------------------------ |
| Next.js                  | `@soroe/soroe/nextjs`          | [Next.js](./nextjs.md)                           |
| Nuxt                     | `@soroe/soroe/nuxt`            | [Nuxt](./nuxt.md)                                |
| SvelteKit                | `@soroe/soroe/sveltekit`       | [SvelteKit](./sveltekit.md)                      |
| Astro                    | `@soroe/soroe/astro`           | [Astro](./astro.md)                              |
| React Router (framework) | None: found in the Vite config | [React Router](./react-router.md)                |
| TanStack Router / Start  | `@soroe/soroe/tanstack-react`  | [TanStack Router and Start](./tanstack-react.md) |

## Your own renderer

`renderer` also accepts a path to a module that implements the renderer interface. See the
[renderer API](../../api/renderer.md).

## Not supported yet

Solid and Ember are not supported. There is no compiler for Solid 2 JSX
that runs as a Bun plugin yet. React Native is not planned.
