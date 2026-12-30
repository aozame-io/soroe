# Parameters

Every parameter read by Soroe and its bundled addons. Parameters merge deeply from the preview to
the meta to the story ([Parameters](../writing-stories/parameters.md)).

| Parameter                                                | Values                                                                                            | Page                                                                                                |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `layout`                                                 | `'padded'` (default), `'centered'`, `'fullscreen'`                                                | [Story layout](../configure/story-layout.md)                                                        |
| `htmlLang`                                               | A language tag such as `'de'`: the `lang` of the story                                            | [Language](#language)                                                                               |
| `docs.lang`                                              | A language tag: the `lang` of the descriptions on docs pages                                      | [Language](#language)                                                                               |
| `docs.canvas.withToolbar`                                | `true` adds zoom and reload buttons over the stories of docs pages                                | [Doc blocks](../writing-docs/doc-blocks.md)                                                         |
| `actions.argTypesRegex`                                  | A regular expression as a string                                                                  | [Actions](../essentials/actions.md)                                                                 |
| `actions.expandLevel`                                    | How many levels of a logged call are open at first (default `1`)                                  | [Actions](../essentials/actions.md#opening-the-arguments)                                           |
| `backgrounds.options`                                    | `{ [id]: { name, value } }`                                                                       | [Backgrounds](../essentials/backgrounds.md)                                                         |
| `backgrounds.grid`                                       | `{ cellSize?, cellAmount?, opacity?, offsetX?, offsetY?, disable? }`                              | [Backgrounds](../essentials/backgrounds.md)                                                         |
| `backgrounds.disable`                                    | `true` removes the tool                                                                           | [Backgrounds](../essentials/backgrounds.md)                                                         |
| `viewport.options`                                       | `{ [id]: { name, styles: { width, height }, type, group, device } }`                              | [Viewport](../essentials/viewport.md)                                                               |
| `viewport.disable`                                       | `true` removes the tool                                                                           | [Viewport](../essentials/viewport.md)                                                               |
| `controls`                                               | `{ expanded, sort, include, exclude, matchers, … }`                                               | [Controls](../essentials/controls.md#configuring-the-panel)                                         |
| `highlight.disable`                                      | `true` turns highlighting off                                                                     | [Highlight](../essentials/highlight.md)                                                             |
| `a11y.test`                                              | `'todo'` (default), `'error'`, `'off'`                                                            | [Accessibility tests](../writing-tests/accessibility-testing.md)                                    |
| `a11y.rules`                                             | `{ [ruleId]: { enabled } }`                                                                       | [Accessibility tests](../writing-tests/accessibility-testing.md)                                    |
| `a11y.config`, `a11y.options`, `a11y.context`            | What axe-core is given: its settings, the options of a run, and what to check                     | [Accessibility tests](../writing-tests/accessibility-testing.md)                                    |
| `a11y.disable`                                           | `true` skips the check                                                                            | [Accessibility tests](../writing-tests/accessibility-testing.md)                                    |
| `test.mockReset`, `test.clearMocks`, `test.restoreMocks` | How spies are reset before each story                                                             | [Interaction tests](../writing-tests/interaction-testing.md#mocks-between-stories)                  |
| `test.dangerouslyIgnoreUnhandledErrors`                  | `true`: errors nothing caught during `play` don't fail the story                                  | [Interaction tests](../writing-tests/interaction-testing.md#unhandled-errors)                       |
| `docs.description.component`, `docs.description.story`   | Markdown                                                                                          | [Autodocs](../writing-docs/autodocs.md)                                                             |
| `docs.source`                                            | `{ code, type, transform, language, format, dark }`                                               | [Code panel](../writing-docs/code-panel.md)                                                         |
| `docs.canvas.sourceState`                                | `'shown'`, `'hidden'`, `'none'`                                                                   | [Autodocs](../writing-docs/autodocs.md)                                                             |
| `docs.story`                                             | `{ inline, height }`                                                                              | [Autodocs](../writing-docs/autodocs.md#customizing-the-page)                                        |
| `docs.codePanel`                                         | `false` hides the Code tab                                                                        | [Code panel](../writing-docs/code-panel.md#hiding-the-tab)                                          |
| `docs.theme`                                             | A theme from `@soroe/soroe/theming`                                                               | [Theming](../configure/theming.md)                                                                  |
| `docs.disable`                                           | `true` leaves the story off docs pages                                                            | [Autodocs](../writing-docs/autodocs.md)                                                             |
| `docs.controls`                                          | `{ include, exclude, sort }` for the args table                                                   | [Autodocs](../writing-docs/autodocs.md#args-table)                                                  |
| `docs.argTypes`                                          | `{ include, exclude, sort }` for the `<ArgTypes>` block                                           | [Doc blocks](../writing-docs/doc-blocks.md)                                                         |
| `docs.extractArgTypes`                                   | `(component) => argTypes`, replacing docgen                                                       | [Subcomponents](../writing-stories/stories-for-multiple-components.md#subcomponents)                |
| `docs.page`, `docs.container`, `docs.components`         | Your own React page template, container and components (with the compatibility plugin)            | [Doc blocks](../writing-docs/doc-blocks.md#your-own-blocks-in-react)                                |
| `docs.subtitle`                                          | Text under the title of a docs page                                                               | [Doc blocks](../writing-docs/doc-blocks.md)                                                         |
| `componentSubtitle`                                      | The same text as `docs.subtitle`, under Storybook's older name; it wins when both are set         | [Doc blocks](../writing-docs/doc-blocks.md)                                                         |
| `docs.toc`                                               | `true` or `{ headingSelector, title, … }`: a table of contents beside the page                    | [Doc blocks](../writing-docs/doc-blocks.md)                                                         |
| `docs.translate`                                         | `(text, context) => string \| undefined`: titles, names and descriptions in the reader's language | [Autodocs](../writing-docs/autodocs.md#in-more-than-one-language)                                   |
| `visual`                                                 | `{ modes, viewports, mask, ignoreSelectors, delay, threshold, maxDiffPixels, … }`                 | [Visual tests](../writing-tests/visual-testing.md)                                                  |
| `chromatic`                                              | Read as well, below `visual` (`modes`, `diffThreshold`, `disableSnapshot`…)                       | [Visual tests](../writing-tests/visual-testing.md#coming-from-chromatic)                            |
| `msw`                                                    | `{ handlers }` or an array (msw addon)                                                            | [Mocking network requests](../writing-stories/mocking-data-and-modules/mocking-network-requests.md) |
| `i18n`                                                   | `{ locales, defaultLocale, dir }`                                                                 | [Locales](../addons/bundled/i18n.md)                                                                |
| `locale`                                                 | A locale the catalog switches to when the story is shown                                          | [Locales](../addons/bundled/i18n.md)                                                                |
| `themes`                                                 | `{ themeOverride, disable }`                                                                      | [Themes](../essentials/themes.md)                                                                   |
| `pseudo`                                                 | `{ hover, focus, …, rootSelector }`                                                               | [Pseudo states](../addons/bundled/pseudo-states.md)                                                 |
| `design`                                                 | `{ type, url, name, accessToken }` or an array                                                    | [Design](../addons/bundled/design.md)                                                               |
| `darkMode`                                               | `{ current, dark, light, darkClass, lightClass, classTarget, stylePreview }`                      | [Dark mode](../addons/bundled/dark-mode.md)                                                         |
| `reactRouter`                                            | `{ routing, location, navigationHistory, hydrationData, future, fallback, disable }`              | [React Router](../addons/bundled/react-router.md#parameters)                                        |
| `devtools.disable`                                       | `true` hides the DevTools tools and panel                                                         | [DevTools](../addons/bundled/devtools.md)                                                           |
| `nextjs`                                                 | `{ appDirectory, navigation, router, image }`                                                     | [Next.js](../get-started/frameworks/nextjs.md)                                                      |
| `nuxt`                                                   | `{ route, fetch, state, cookies, runtimeConfig, appConfig }`                                      | [Nuxt](../get-started/frameworks/nuxt.md)                                                           |
| `tanstack.router`                                        | The route a story is shown in, its params and its loader data                                     | [TanStack Router and Start](../get-started/frameworks/tanstack-react.md)                            |

## Language

The page of a story is marked as English (`<html lang="en">`). When a story shows text in another
language, name it with `parameters.htmlLang`, so that screen readers pronounce it right and the
browser picks the right fonts and hyphenation. As in Storybook, it becomes the `lang` attribute of the
story's root, and of each story on a docs page.

`parameters.docs.lang` does the same for what you write about the component: the descriptions of the
component, of its stories and of its args on docs pages. The words Soroe adds stay in the language of
its UI.

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  // The descriptions of this component are written in Japanese
  parameters: { docs: { lang: 'ja' } },
} satisfies Meta<typeof Button>;
export default meta;

export const German: StoryObj<typeof meta> = {
  args: { label: 'Speichern' },
  parameters: { htmlLang: 'de' },
};
```
