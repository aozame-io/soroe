# Third-party notices

## Bundled libraries (vendor/)

Soroe installs no dependencies. The libraries its preview runs (Testing Library, user-event,
jest-dom, Vitest's expect / spy, chai and marked, with their own dependencies), Preact and
Najimu, with which the catalog's own screens are drawn (it holds modern-screenshot, for PNG and WebP pictures, and
jsdiff and parts of highlight.js, for the changed lines of docs pages),
Valibot, which checks the data that comes from outside, acorn, which reads modules for the list of changed stories,
Sucrase, which compiles the TSX that is written in the Code tab,
and postcss-import, which its bundler runs in projects with a PostCSS config, are bundled into `vendor/` when the package
is built (`scripts/vendor.ts`). `vendor/LICENSES.md` lists every bundled package with its license. axe-core (MPL-2.0) is not bundled: `@soroe/addon-a11y` depends on it.

## Geist and Geist Mono

The typeface of the catalog UI. `vendor/ui/fonts/` (from `@najimu/theme`) holds subsets of Geist and Geist Mono 1.10.0 (Latin,
weights 400 to 700), renamed "Soroe Sans" and "Soroe Mono" in the stylesheet. Source:
<https://github.com/vercel/geist-font>, SIL Open Font License 1.1, Copyright (c) 2023 Vercel, in
collaboration with basement.studio. The license is in `vendor/ui/fonts/OFL.txt`.

## bekko-embedding-v1-a8m and ONNX Runtime Web

The search of the guide site, and of catalogs with `@soroe/addon-semantic-search`, finds things by meaning in the
reader's browser. `packages/addon-semantic-search/model/` holds
`hotchpotch/bekko-embedding-v1-a8m`, made smaller by `scripts/site/searchModel.ts` (fewer words, in 4 bits each). Source:
<https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m>, MIT License. It runs with ONNX Runtime Web
(<https://github.com/microsoft/onnxruntime>, MIT License, Copyright (c) Microsoft Corporation). Neither is in
the `@soroe/soroe` package.

## storybook-addon-tag-badges

`src/ui/addons/tagBadges/shared.ts` follows `storybook-addon-tag-badges` (the default badge config, tag
patterns, display rules and the colours of its style presets), so that its manager config works
unchanged. Source: <https://github.com/Sidnioulz/storybook-addon-tag-badges>, MIT License, Copyright
(c) 2024 Storybook contributors.

## storybook-dark-mode

`src/ui/addons/darkMode/` follows `storybook-dark-mode` (its parameters, storage key, events and the order
in which the saved choice, `current` and the OS setting apply), so that its configuration works
unchanged. Source: <https://github.com/hipstersmoothie/storybook-dark-mode>, MIT License, Copyright
(c) 2019 Andrew Lisowski.

## storybook-react-i18next and storybook-i18n

`src/ui/addons/reactI18next/preview.ts` follows the decorator of `storybook-react-i18next`, and
`src/ui/addons/i18n/` reads `storybook-i18n`'s globals, `parameters.locale` and `LOCALE_CHANGED`, so that
their configuration works unchanged. Sources: <https://github.com/stevensacks/storybook-react-i18next>
and <https://github.com/stevensacks/storybook-i18n>, MIT License, Copyright (c) 2021 and 2023 Storybook contributors.

## storybook-addon-rtl

`src/ui/addons/rtl/` follows `storybook-addon-rtl` (its global, the id of its tool and what it sets), so that
its configuration works unchanged. Source: <https://github.com/literalpie/storybook-addon-rtl>, MIT
License, Copyright (c) 2024 Benjamin Kindle.

## msw-storybook-addon

`src/ui/addons/msw/` is ported from `msw-storybook-addon` 3.0.4 and changed for Soroe (Soroe's types and
preview API instead of Storybook's), so that its setup works without installing Storybook. Source:
<https://github.com/mswjs/msw-storybook-addon>, MIT License, Copyright (c) 2026–present Artem
Zakharchenko.

## storybook-addon-remix-react-router

`src/ui/addons/reactRouter/` (except `manager.ts`, `preview.ts` and `utils/emitEvent.ts`) is ported from
`storybook-addon-remix-react-router` 8.0.0 and changed for Soroe (stricter types, Soroe's
preview API instead of Storybook's); each ported file says so. Source:
<https://github.com/JesusTheHun/storybook-addon-remix-react-router>, Apache License 2.0, Copyright (c)
2023-Present Jonathan MASSUCHETTI. The license text is in `src/ui/addons/reactRouter/LICENSE`.

## @storybook/tanstack-react

`src/compile/frameworks/tanstack/` is ported from Storybook's `@storybook/tanstack-react` 11.1.0 and changed for
Soroe (Soroe's preview API and spies instead of Storybook's, the bundling part as plugins of Soroe's
own), so that `parameters.tanstack.router` and the mocks of TanStack Start work as they do there.
Source: <https://github.com/storybookjs/storybook/tree/next/code/frameworks/tanstack-react>, MIT
License, Copyright (c) 2024 Storybook.

## @storybook/angular

`src/story/angular/`, `src/compile/angular/` (the story wrapper component, the bootstrap queue, the template built from a
component's selector and args, `moduleMetadata` / `applicationConfig` / `componentWrapperDecorator`,
`argsToTemplate`, the arg types read from Compodoc's output) is ported from Storybook's
`@storybook/angular` and `@storybook/angular-compodoc` 11.1.0 and changed for Soroe (Soroe's renderer
contract, a Bun plugin instead of the Angular CLI builder), so that Angular stories render as they do
there. Source: <https://github.com/storybookjs/storybook/tree/next/code/frameworks/angular>, MIT
License, Copyright (c) 2024 Storybook.

## Storybook

`src/shared/csf/csf.ts` (`sanitize`, `toId`, `storyNameFromExport`) is ported from Storybook's
`storybook/internal/csf` so that story ids match Storybook. `src/story/run/mountUtils.ts` (`getUsedProps`,
`mountDestructured`) is ported from Storybook's `preview-api` (`mount-utils.ts`) so that `play`
functions that destructure `mount` are detected the same way. `vendor/ui/vision.js` (the
vision simulator's filters, from `@najimu/devtools`) is taken from Storybook's a11y addon (`visionSimulatorFilters.ts`), and
`src/ui/preview/highlight/highlightBoxes.ts` follows its highlight feature (`highlight/utils.ts`).
`src/story/testing/spy.ts` follows `storybook/test`'s spy registry (`test/spy.ts`), and the SvelteKit mocks
(`src/compile/frameworks/sveltekit/preview.ts`, `mocks/{navigation,forms,state.svelte,docsIsolation}.ts`) port
`@storybook/sveltekit`'s (`src/preview.ts`, `src/mocks/`, `static/app-state-mock.svelte.js`).
`src/viewport.ts` has the devices of Storybook's viewport addon (`viewport/defaults.ts`).
`src/story/svelteCsf/`, `src/compile/svelteCsf/` follows the Svelte CSF of `@storybook/svelte` (`src/svelte-csf/`).
`src/story/run/simulatePageLoad.ts` is ported from Storybook's `preview-api` (`preview-web/simulate-pageload.ts`).
Source: <https://github.com/storybookjs/storybook>, MIT License, Copyright (c)
2024 Storybook.

## MIT License

The license of every section above marked "MIT License", with their copyright notices:

```text
Copyright (c) 2024 Storybook contributors (storybook-addon-tag-badges)
Copyright (c) 2019 Andrew Lisowski <lisowski54@gmail.com> (storybook-dark-mode)
Copyright (c) 2021 Storybook contributors (storybook-react-i18next)
Copyright (c) 2023 Storybook contributors (storybook-i18n)
Copyright (c) 2024 Benjamin Kindle (storybook-addon-rtl)
Copyright (c) 2026–present Artem Zakharchenko (msw-storybook-addon)
Copyright (c) 2024 Storybook (storybook)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NON-INFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
