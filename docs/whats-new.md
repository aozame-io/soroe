# What's new

These pages describe the current source, which can be ahead of the versions on npm. 0.2.0 has everything that these pages
mark with "Added after" an earlier version. A plain install gives you 0.2.0:

```sh
bun add -d @soroe/soroe
```

To see which version you have, and which ones npm has:

```sh
bunx soroe --version
bun info @soroe/soroe dist-tags
```

To read the documentation of a released version, open its tag: [docs for 0.2.0](https://github.com/aozame-io/soroe/tree/v0.2.0/docs).
The notes of each release are on [GitHub Releases](https://github.com/aozame-io/soroe/releases).

## 0.2.0

When you update from 0.1.1, check these three first. They can need a change in your project:

- **You need to change your stories if they import test helpers from `@soroe/soroe` itself.** Those older helpers are gone. Import
  these from [`@soroe/soroe/test`](./writing-tests/interaction-testing.md) instead:

  | Before          | Now                                                              |
  | --------------- | ---------------------------------------------------------------- |
  | `fn`, `waitFor` | The same names                                                   |
  | `mocked`        | The same name. It no longer throws for a function without a mock |
  | `isMock`        | `isMockFunction`                                                 |
  | `find`          | `within(canvasElement).getByRole()` and the other queries        |
  | `type`          | `userEvent.type()`                                               |
  | `assert`        | `expect`                                                         |
  | `sleep`         | `waitFor`, which waits only as long as needed                    |

- **`soroe test` now fails when the catalog has no stories**, with exit code 1. It used to succeed, also when a typo in
  [`stories`](./writing-stories/index.md) was the reason. If your CI fails after the update, check `stories` in the config. If the
  package really has no stories yet, run `soroe test --passWithNoTests`
- **The type check now reports a story that leaves out a required prop**, as Storybook's types do. It concerns
  `StoryObj<typeof meta>` of a meta written with `satisfies Meta<…>`, and `meta.story()`. Stories run as before. If `tsc` fails
  after the update, give the prop in the `args` of the story, or in the meta for all its stories. For a story whose `render` does
  not read the args, use `StoryObj<typeof Button>` ([TypeScript](./writing-stories/typescript.md#typing-csf-3-stories)). With
  `Meta<typeof Component>` in a Vue project, args are now checked against the props, which they were not

Added:

- A [config](./api/main-config.md) with an option Soroe does not have is told: ``titel is not an option: did you mean `title`?``
- A glob of `stories` that matches no file is told by `soroe dev`, `build` and `test`
- `@soroe/soroe/vue` has [`definePreview`](./writing-stories/csf-factories.md), as the entries for Svelte and Angular do

Changed:

- A published catalog loads less before a story shows. A story file that imports only `fn` and other spies from `@soroe/soroe/test` no
  longer loads Testing Library and `expect` with them, about 120 KB of gzip. Story files that use more of it load about 10 KB less
- `npm install` takes less time in a project that has neither Vite nor MSW 3: about 6 seconds instead of 10 with React alone, and 8
  instead of 12 with MSW 2, measured without a cache. npm no longer looks up the packages of TanStack Start and MSW there
- npm no longer refuses a [TanStack Start](./get-started/frameworks/tanstack-react.md#tanstack-start) older than 1.167.16 or an
  [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) older than 2.8. `soroe dev`, `soroe build` and
  `soroe test` warn about it instead when the project uses them in its catalog

Fixed:

- One story file with a syntax error stopped `soroe dev` from starting, without naming the file. The other stories now show, and the
  sidebar and the terminal name the file, the line and the column
- Correct stories were type errors: with args besides the component's props (`Meta<ButtonProps & { note: string }>`), for class
  components, and with `Meta<typeof Component>` in Svelte
- A project as Storybook 11 sets it up could not [run both side by side](./migration.md#6-run-both-side-by-side): the build stopped at
  `definePreview` of the framework package, `addonA11y()` and `addonDocs()` in the preview
- [Vitest and `bun test`](./writing-tests/integrations/vitest.md) failed when `stories` also names MDX pages. They now leave the pages out
- The config that `soroe init` writes for Next.js and Astro failed the type check, which stopped `next build`

## 0.1.1

Added since 0.1.0:

- Stories show in a [sandboxed iframe](./sharing/embed.md#in-a-sandboxed-iframe) without `allow-same-origin`, where the browser gives
  a page no storage. With the MSW addon every story failed there

Changed:

- The sidebar of a large catalog answers faster: with about 3,000 stories, filtering takes about 60 ms instead of 300. When more than
  2,000 rows are open, only the rows near the visible part are on the page, so the browser's own find (`Ctrl F`) misses the others. The
  filter and the search (`⌘ K` / `Ctrl K`) find them all
- The first page loads less script. The parts for docs pages, Inspect, Measure and highlights load when they are first used
- `soroe dev --https` loads the preview only through the certificate you gave with `--ssl-cert`. If that certificate has expired, the
  preview no longer opens, and an error tells you to make a new one
- A catalog in dark colors prints in light colors
- The cards of a [review](./ai/tools.md#reviewing-a-change) show the component and the story on two lines, and the name opens the story too

Fixed:

- In the [Code tab](./writing-docs/code-panel.md#editing-the-code), the error for unfinished code gave a place that was not in your
  code, and emptied code gave an error. Emptied code now draws nothing
- In the [Elements panel](./addons/bundled/devtools.md#change-styles-and-html), <kbd>Esc</kbd> while you add a property still added it,
  and <kbd>Enter</kbd> in the chosen line of the HTML did not start writing
- A menu of the toolbar closed at once when the toolbar changed while you pressed its button

## 0.1.0

Everything that came in the pre-releases from 0.1.0-alpha.8 to [0.1.0-rc.1](#010-rc1), listed below, is now in the default
version. The largest additions since 0.0.5:

- [Compare mode](./sharing/compare.md) shows stories and docs pages before and after a change, with only what changed in the list
- The [Elements panel](./addons/bundled/devtools.md#change-styles-and-html) shows the HTML and the CSS of a story. You can change both there
- The code of a story in the [Code tab](./writing-docs/code-panel.md#editing-the-code), and
  [functions such as `onClick`](./essentials/controls.md#writing-javascript-for-a-function) in Controls, can be edited in the browser
- [Search](./get-started/browse-stories.md#search-in-docs-and-descriptions) has a window of its own, with a preview of the chosen result
- The [page with all components](./get-started/browse-stories.md#see-components-side-by-side) can be filtered, and shown as a list
- [Export](./addons/bundled/export.md) saves a story or a docs page as a PNG, WebP, SVG or PDF, and a catalog as one ZIP archive
- [Links to stories](./sharing/links.md) show a title and a picture in Slack, Discord and X
- [`gotoStory`](./writing-tests/integrations/stories-in-end-to-end-tests.md) opens a story in your own Playwright tests
- [Themes](./configure/theming.md#sizes) can set the sizes, the icons, and a light and a dark version
- [Angular](./get-started/frameworks/angular.md) catalogs of large projects build, and
  [Astro](./get-started/frameworks/astro.md#what-is-read-from-the-site) reads more of the site

When you update from 0.0.5, these work differently:

- The button of the [dark-mode addon](./addons/bundled/dark-mode.md) switches only your components and docs pages. The catalog around them has
  its own choice on the [Theme page of the settings](./configure/features-and-behavior.md#theme). Where neither `stylePreview` nor
  `useDarkMode()` is used, the button switches the catalog as before
- `soroe test` takes its pictures with `prefers-color-scheme: light`, whatever your OS uses, and waits until animations have ended. If
  a visual test differs after the update, set [`prefersColorScheme`](./writing-tests/visual-testing.md) or approve the new picture
- `soroe test --coverage` writes paths relative to the project into `lcov.info`
- `soroe preview` answers only to `localhost`, addresses, the `--host` name and the [allowed hosts](./api/main-config.md#security). If you
  open it under another name, such as a Docker Compose service, add that name to `core.allowedHosts`
- "Update story" and "Create new story" under the controls are gone, and so is laying a design over the story in the Design panel
- Text, icons and buttons of the catalog are larger, and its light background is a cool gray. A
  [theme](./configure/theming.md#sizes) and the settings can change both

## 0.1.0-rc.1

Added since 0.1.0-beta.4:

- The [Elements panel](./addons/bundled/devtools.md#inspect) of the devtools addon shows the HTML, a table of the CSS
  that applies, and the rules, in any combination, side by side or above each other. The HTML is written right in its lines.
  The description at the pointer can wait, or stay away. What you change in Controls is listed with the other changes
- `table` of [`@soroe/soroe/ui`](./addons/addons-api.md#building-ui) takes `compact: true`, which makes its rows lower

Changed:

- `soroe preview` answers only to `localhost`, addresses, the `--host` name and the
  [allowed hosts](./api/main-config.md#security), and only pages of those can read its `index.json` and manifests. Any website
  you had open could read them before. If you open it under another name, such as a Docker Compose service or a reverse proxy,
  pass that name to `--host` or add it to `core.allowedHosts`
- The documentation site is made of the same components as the catalog, and has its colors

Fixed:

- In [Controls](./essentials/controls.md), a color without a value looked black. It now has a checkerboard
- Pressing `⌘ K` / `Ctrl K` right after closing the search did not open it again
- [Inspect](./addons/bundled/devtools.md#inspect) of the devtools addon opens its panel where you last had it. It used to move the panel to the
  right, and back below the story when it was turned off
- The page with every component [side by side](./get-started/browse-stories.md#see-components-side-by-side) could freeze in Firefox:
  nothing on it was painted again, so clicks seemed to do nothing
- The [MCP server](./ai/mcp.md) refuses a request that holds more than 20 messages. One request could keep it busy for long

## 0.1.0-beta.4

Added since 0.1.0-beta.3:

- [`@soroe/soroe/ui`](./addons/addons-api.md#building-ui) also has tables, tabs, disclosures, icon buttons, links that look like buttons,
  file fields and keyboard keys

Changed:

- In `@soroe/soroe/ui`, `button` takes `emphasis: 'strong'` instead of `tone: 'primary'`, and `emphasis: 'quiet'` instead of `quiet`. A filled red
  button needs both `tone: 'danger'` and `emphasis: 'strong'`
- Checkboxes, radio buttons and the color swatches in [Controls](./essentials/controls.md) are larger, and the tables of props and controls have
  plainer headings

Fixed:

- With `skipLibCheck` off, `tsc` failed with "Cannot find module 'bun'" in projects that import `@soroe/soroe/vitest` and do not
  have `@types/bun`
- The `light` and `dark` themes of the [dark-mode addon](./addons/bundled/dark-mode.md) were missing on the page with all components,
  the review and the settings when one of them was opened first
- With the dark-mode addon, [a light and a dark theme in `.soroe/manager.ts`](./configure/theming.md#a-light-and-a-dark-theme) gave way to
  the built-in ones. Now they stay, and show from the first paint

## 0.1.0-beta.3

Added since 0.1.0-beta.2:

- The code in the [Code tab](./writing-docs/code-panel.md#editing-the-code) can be edited, and the story follows. **Undo all edits** brings
  the story's own code back. Nothing is saved, and links do not carry the code
- [JavaScript for a function](./essentials/controls.md#writing-javascript-for-a-function) such as `onClick`, written in the Controls
  panel and used right away. The field has colors, two spaces for Tab, and a button back to the original. The code is never put in the link
- [Inspect](./addons/bundled/devtools.md#change-styles-and-html) of the devtools addon opens a panel on the right with the HTML of the
  story and the CSS of the element. Both can be changed there, properties can be added, and the story shows it at once. A sign in the
  toolbar leads to the differences, and **Clear** takes them back. Your files stay as they are
- A list for the [page with all components](./get-started/browse-stories.md#see-components-side-by-side): one line for each, with a
  small live preview, its name and its group. **Small**, **Medium** and **Large** change the size of the previews
- The browser [says that it is the device](./essentials/viewport.md#what-the-browser-says-it-is) chosen in the viewport menu:
  `navigator.userAgent` and the like, and `matchMedia()` for touch. Your own options do the same with a `device`; those that are only a
  size work as before
- Addons can add their own results to the search: [`experimental_searchFiles`](./addons/writing-presets.md#adding-files-for-the-search)
  in a preset makes the files, and [`experimental_setSearchSource`](./addons/addons-api.md#search) shows what is found with them
- [Compare mode](./sharing/compare.md#docs-pages) shows the docs page of a component before and after, too, with the slider, side by side
  and as a difference. In a catalog built with `--review`, **Changed lines** shows what changed in the description, the props and the code
  of the stories
- [The icon of the browser tab](./configure/images-and-assets.md#the-browser-tabs-icon) is the project's: `favicon.svg` or `favicon.ico`
  in a static folder such as `public/`, as in Storybook, or the new setting `favicon`. Without them, a square `brandImage` is used
- `@soroe/soroe/ui` has the parts of Soroe's own screens for [the panels and pages of addons](./addons/addons-api.md#building-ui): buttons,
  fields, badges and more
- [`parameters.docs.translate`](./writing-docs/autodocs.md#in-more-than-one-language) also gets the categories of args (`category`)
- The documentation site: **Copy page** copies a page as Markdown for an AI assistant, the Japanese and Chinese pages have Markdown and an
  `llms.txt` of their own, and the search also finds pages that are near in meaning

Changed:

- Text, icons and buttons of the catalog are larger: normal text has 16 pixels instead of 14, and the smallest text 14 instead of 12.
  [`fontSize` and `controlHeight`](./configure/theming.md#sizes) of the theme change them; a theme that sets them keeps its values
- The mark at the top of the sidebar is the same picture as Soroe's icon in the browser tab, white on purple in every theme. A catalog
  with its own `brandImage` keeps it
- `soroe init` writes a [`storySort`](./configure/sidebar-and-urls.md#order) in the config: a welcome page and guides first, then
  components, then pages. Configs that exist stay as they are
- [Search](./get-started/browse-stories.md#search-in-docs-and-descriptions) opens in a window of its own, with `⌘ K` / `Ctrl K` or the
  button at the top of the sidebar. All results are in one list without **Show more**, next to a preview of the chosen one. The field
  in the sidebar now filters the components only
- The changed stories of [`soroe build --review`](./sharing/compare.md#the-stories-that-changed) have no page of their own any more. The
  [page with all components](./get-started/browse-stories.md#see-components-side-by-side) shows them instead: **Changed only** narrows
  it, and each component is marked as new, modified or related. Links to `?path=/review/` open it that way
- **Compare mode** opens the first story that changed, if the one on screen did not. It opened the list before
- A [viewport larger than the canvas](./essentials/viewport.md#fit-into-the-canvas) is shown smaller, so all of it is seen without
  scrolling, also without the device frame. The zoom buttons go on from that scale
- The toolbar shows the zoom as a percentage. The zoom in button is colored above 100%, and the zoom out button below it

Fixed:

- [Angular](./get-started/frameworks/angular.md): `soroe build` stopped in projects where a component imports a type in the same way as a
  value, or where a file exports a type of a package. Services injected through the constructor now work without decorator metadata
- Angular: the [settings of `angular.json`](./get-started/frameworks/angular.md#workspace-settings) are those of the project that has the
  Storybook, with the files in its `polyfills`. The first application was read before
- A `.stories.ts` file with a generic arrow function, such as `<T>(value: T) => value`, stopped the build with "Unexpected const"
- Sass older than 1.68 failed on a stylesheet of a package
- `url()` in Sass and Less finds files of packages (`~pkg/a.woff2`), and files next to the partial that names them
- `export const tags = ['autodocs']` in the preview file gives docs pages, as in Storybook
- Exported classes and enums of a story file were listed as stories
- `soroe dev` closed the connection of the first page when its files took more than 10 seconds to bundle, and the canvas stayed empty
- `parameters.fileName` has the path of the story file, as in Storybook
- Angular: a published catalog leaves out Angular's checks for development (`ngDevMode`), as Storybook does. They stopped some stories
  that Storybook shows, such as one with `RouterModule.forRoot()` in its module metadata
- Angular: `play` starts after the router has shown its first page
- Angular with zone.js: what a component changes after an `await` is shown. The screen stayed as it was before
- In the sidebar, the mark of a changed story lay over the arrow of its tests
- In a narrow sidebar, the icon of the catalog was squeezed by the name. It keeps its size now, and the name is left out
- In a [review](./ai/tools.md#reviewing-a-change), the small previews did not follow the language and the theme that the catalog is set to
- In a narrow window, the bar at the bottom of a story in a review cut the name of the story
- A catalog that uses [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) sometimes stayed empty after it was
  loaded again. It also draws its first story up to a second sooner after a reload
- A canvas flashed pale blue for a moment, most visibly in the dark, just before its first story appeared. While a
  story loads, the canvas no longer turns bluish gray and then white either: stories with `layout: 'fullscreen'` are waited for on white,
  and stories that you opened before on their own background color
- Props typed from a constant, such as `(typeof SIZES)[number]` or `keyof typeof tones`, had a text field in
  [Controls](./essentials/controls.md#inferred-controls) instead of their choices
- The tabs of the props table on docs pages did not follow the arrow keys
- With `skipLibCheck` off, `tsc` failed with "Cannot find module 'valibot'" in projects that import `@soroe/soroe/nextjs` or
  `@soroe/soroe/vitest`

## 0.1.0-beta.2

Changed since 0.1.0-beta.1:

- The light catalog is a cool gray instead of white, and so is the canvas behind your components. **Light background** on the
  [Theme page of the settings](./configure/features-and-behavior.md#theme) turns both white again. A background of your own stays as it is
- [Comparing](./sharing/compare.md) is now a mode of its own. **Compare mode** at the top of the sidebar leads into it and back to the
  catalog as usual. The list of changed stories and its filter are only there in that mode
- Under the search box, **All** and **Changed only** replace the button whose name changed from "Show" to "Showing"
- **Before** and **After** stand in one row with the views of the comparison, so one of them is always marked
- The bar over a compared story no longer shows its number and a progress bar. They looked like a record of what was reviewed,
  which Soroe does not keep
- The [list of changed stories](./sharing/compare.md#the-stories-that-changed) follows the names that stories import. In a library with
  one entry, such as `components/index.ts`, a change to one component no longer lists the stories of all the others. The stories of the
  changed component itself come first, and comments, types and formatting list nothing. The marks in the sidebar of `soroe dev` and the
  `stories changed` tool do the same
- `soroe dev` and `soroe build` [warn about config values they cannot use](./api/main-config.md), with the file, the option and the
  reason. They were left out without a word before. A title of more than 500 characters is cut
- Titles and names of stories and docs pages can have 500 characters, and descriptions 20,000. Longer ones are cut, and `soroe dev` and
  `soroe build` name the file and the export. Ids and links stay the same
- The [page with all components](./get-started/browse-stories.md#see-components-side-by-side) can be filtered by name, and its groups open
  and close, one by one or all at once. Pressing its button in the sidebar again goes back to the story
- One wrong value in `env`, `define`, or a list of the config no longer turns off the others
- `--port` refuses anything but a whole number from 0 to 65535, and options that need a value refuse an empty one
- The [tools for AI agents](./ai/tools.md) check every argument, and say which part does not fit and why. An entry of `stories` that
  names no story was skipped before
- `soroeTest()` and the Next.js preset warn in the same way about an option, or a value of `next.config`, that they cannot use
- On a computer, [the sidebar stays on the left](./get-started/browse-stories.md#phones-and-tablets) however narrow the window is. The bar at the
  bottom is now only for phones and tablets
- The toolbar button of the [dark-mode addon](./addons/bundled/dark-mode.md) switches only your components and docs pages. The
  catalog around them has its own choice on the [Theme page of the settings](./configure/features-and-behavior.md#theme). Where
  neither `stylePreview` nor `useDarkMode()` is used, the button switches the catalog as before
- The [viewport](./essentials/viewport.md) tool in the toolbar is only an icon. It is highlighted while a size is chosen, and its tooltip
  has the name and the size

Added:

- [Docs pages in the comparison](./sharing/compare.md#the-stories-that-changed): `soroe build --review` also lists the MDX and Markdown
  pages that changed. The compare mode shows their lines as a pull request does, with **+** and **−**

Removed:

- `soroe figma pull`, and the switch in the [Design panel](./addons/bundled/design.md) that laid a design over the story. The
  panel still shows designs next to the story. A `figspec` design needs an `accessToken`
- The **Seen** marks in the [list of changed stories](./sharing/compare.md#the-stories-that-changed), and the count of the
  stories you opened. They stayed in one browser, so nobody else could tell what was reviewed

Fixed:

- Opening another story or docs page no longer flashes an empty canvas, or a docs page whose stories are still missing. The
  one before stays until the next is drawn, also on a slow connection, and the toolbar and the panel change with it. In
  browsers without view transitions within a page, such as Firefox before 144, the steps in between can still be seen
- The marks for changed stories in the sidebar of `soroe dev`, and the `stories changed` tool, left out changes to style sheets
- In a narrow window, the note of the [Difference](./sharing/compare.md) view was squeezed beside the buttons, in up to six
  lines. It is now below them
- `soroe tools inspect --viewport 375` took no notice of a width alone, and used the default size
- The number on the **Actions** tab counted the rows, so clicking a button six times could show 1. It now counts
  [the calls](./essentials/actions.md), like the number in the panel
- The list in the sidebar jumped back to the story on screen when you scrolled with the scrollbar in the first seconds, and when
  you left a page such as the one with all components. After a search it started from the top. It now stays where you left it

## 0.1.0-beta.1

Changed since 0.1.0-alpha.10:

- `soroe test` no longer follows the dark appearance of your OS: stories are tested and captured with
  `prefers-color-scheme: light`, unless you set [`prefersColorScheme`](./writing-tests/visual-testing.md)

Removed:

- The bar under the controls with "Update story" and "Create new story", which wrote the values to your story file. The
  catalog no longer changes your stories. To keep a value, write it in the story's `args`; "Reset all controls" is still at the
  top of the table. `parameters.controls.disableSaveFromUI` has no effect any more and can be deleted

Fixed:

- Addons written for 0.0.5, such as those made by `soroe init addon`, show their toolbar buttons again, and the `footer` of
  `toolMenu` is drawn
- `soroe dev` refuses WebSocket connections from other websites to the targets of [`server.proxy`](./configure/vite.md). It passes the
  client's `Origin`, cookies and subprotocols on to the target, and follows the rule's `headers`, `changeOrigin` and `secure`
- When the project was reached through a symlink, `soroe test --coverage` left files out, and the lines of a failing story had
  a long path instead of the one in the project
- Saving a docs page with long code as [PNG or WebP](./addons/bundled/export.md) took minutes, and the page did not respond meanwhile.
  It now takes seconds, up to about 15 for thousands of lines

## 0.1.0-alpha.10

Added since 0.1.0-alpha.9:

- [`walkPlay`](./addons/addons-api.md#preview) tells an addon whether the play function passed, and if not, why
- An addon can [give a story in an iframe other args](./addons/addons-api.md#args-of-a-story-frame), and change them later
- Every function of an addon's preset gets [the project folder](./addons/writing-presets.md#the-project-folder) as `root`
- [Args in the URL](./writing-stories/args.md#args-in-the-url) keep text in any language, such as `label:カートに入れる`, so links to a story do too
- A story in an iframe [tells the page around it its size](./sharing/embed.md#fit-the-iframe-to-the-story), so that the iframe can fit it

Changed:

- Addons call [`toolButton` and `toolMenu`](./addons/addons-api.md#building-ui) with one object: `toolButton('copy', 'Copy', onClick)` is now
  `toolButton({ icon: 'copy', label: 'Copy', onClick })`. What was the `footer` of `toolMenu` comes after the object

Fixed:

- A docs page stopped responding when an arg held the bytes of a file, and "Show code" was missing under a story with very long code.
  Bytes are now written short, and code after its first 100,000 characters has no colors
- In a catalog with many tools, the page stopped responding at some widths of the window
- PNG and WebP pictures of a scrolled page showed an open dialog, and what sticks to the window such as the list of
  headings on a docs page, as if the page was not scrolled. They are now where you see them
- With TypeScript 7 alone, a Vue component whose props are a type from a package failed with an error that did not help.
  It now says [what to install](./get-started/frameworks/vue.md)
- `soroe figma pull` removes the saved frames when no story names one any more

## 0.1.0-alpha.9

Added to the catalog since 0.1.0-alpha.8:

- [Links to stories](./sharing/links.md) that are pasted into Slack, Discord or X show the title and a picture of the story, once
  `share` is in the config
- [`gotoStory`](./writing-tests/integrations/stories-in-end-to-end-tests.md) from `@soroe/soroe/playwright` opens a story in your own
  Playwright tests, also in WebKit and Firefox

Added to [Soroe UI](https://aozame-io.github.io/najimu/) since 0.1.0-alpha.8:

- [`DragArea`](https://aozame-io.github.io/najimu/components/drag-and-drop) moves your own elements by dragging or with the arrow keys: in a list, between lists and in a
  tree. `@soroe/ui/drag` does the same without a framework
- [`Guide` and `GuideTips`](https://aozame-io.github.io/najimu/components/guides) explain a task on the screen itself, and
  [`GuideEditor`](https://aozame-io.github.io/najimu/components/guides#make-guides-on-the-screen) lets people who write no code make such guides
- [`CsvViewer`, `JsonViewer` and `SheetView`](https://aozame-io.github.io/najimu/components/viewers) show CSV and JSON files, and tables with hundreds of thousands of rows.
  [`FontViewer`](https://aozame-io.github.io/najimu/components/fonts) shows a font file. [`FilePreview`](https://aozame-io.github.io/najimu/components/files#with-viewers) opens files with them
- [Comments on files](https://aozame-io.github.io/najimu/components/comments): on cells and values in these viewers, and with `CommentArea` in a viewer of your own. In a newer
  file they find their place again
- [`QrCode` and `Barcode`](https://aozame-io.github.io/najimu/components/codes) make codes to scan, [`CodeScanner`](https://aozame-io.github.io/najimu/components/camera#read-a-code) reads them, and
  [`PhotoCamera`](https://aozame-io.github.io/najimu/components/camera) takes photos
- [`TiltCard`, `PaymentCard`, `MemberCard` and `Ticket`](https://aozame-io.github.io/najimu/components/cards): cards that people turn by hand, in 3D
- [`DeviceFrame`](https://aozame-io.github.io/najimu/components/devices) draws a phone, a tablet, a laptop or a monitor around a picture or a part of your app
- [`LinkCard`, `ShareTags` and `ShareImage`](https://aozame-io.github.io/najimu/components/links) for link previews: the card in your app, and what your page tells other sites
- [`CodeRunner`](https://aozame-io.github.io/najimu/components/code-runner) runs JavaScript that is text, away from the app
- [`InstallSteps`](https://aozame-io.github.io/najimu/installable) shows how to put a web app on the home screen of an iPhone or in the Dock of a Mac
- [`CopyButton`](https://aozame-io.github.io/najimu/components/buttons) copies pictures too, and [`LocationButton`](https://aozame-io.github.io/najimu/components/location) asks where the person is

Changed:

- What is dragged in a `Board`, a `Dashboard` and a `SortableList` follows the pointer, and the others make room. Before, it stayed in
  its place and a line showed where it would go
- `FileBrowser` scrolls when a file is dragged to its edge

## 0.1.0-alpha.8

Added to the catalog since 0.0.5:

- [Export](./addons/bundled/export.md): a new addon that saves a story or a docs page as a PNG, WebP, SVG or PDF, and a
  built catalog as one ZIP archive
- `soroe figma pull` saves the Figma frames that stories name, so
  that the Design panel shows them without a token (removed in [0.1.0-beta.2](#010-beta2))
- [Compare](./sharing/compare.md#several-points-in-the-past) takes several points in the past, such as a branch and the last
  releases, with a list of the changed stories for each
- A theme can set the [sizes](./configure/theming.md#sizes) of the text, the spacing and the corners, the
  [style of the icons](./configure/theming.md#icons), and [a light and a dark version](./configure/theming.md#a-light-and-a-dark-theme).
  [Ten example themes](./examples.md#themes-for-the-catalog-ui) show what it can do
- [Drawing](./addons/bundled/draw.md) works in a comparison, on the page with all components, and on pages without a toolbar
- [Astro](./get-started/frameworks/astro.md#what-is-read-from-the-site): Vue and Svelte islands, `<style lang="scss">`, the
  `vite` part of `astro.config` with its plugins, and global stylesheets. A save updates the story
- [Next.js](./get-started/frameworks/nextjs.md#mdx-in-components): a component can import an `.mdx` file, as with `@next/mdx`.
  A `.mdx` file that the preview or a story imports, such as a template for `docs.page`, is compiled too
- The catalog says what it is waiting for, and offers **Try again** when the stories cannot be loaded
- `soroe` answers a wrong command or option with the right one, and `soroe --help` starts with a summary for coding agents.
  The documentation site has an `llms.txt`

Added to [Soroe UI](https://aozame-io.github.io/najimu/) since 0.0.5:

- For chats: [messages that come in piece by piece](https://aozame-io.github.io/najimu/components/chat), [an assistant's thinking, tools and sources](https://aozame-io.github.io/najimu/components/assistant),
  [conversations, reactions, replies and mentions](https://aozame-io.github.io/najimu/components/messaging), [a voice recorder](https://aozame-io.github.io/najimu/components/recorder),
  [a conversation by voice](https://aozame-io.github.io/najimu/components/voice) and [an emoji picker](https://aozame-io.github.io/najimu/components/emoji)
- For data: [`Board`](https://aozame-io.github.io/najimu/components/data#cards-in-columns), [`DataGrid`](https://aozame-io.github.io/najimu/components/data#a-table-to-edit), a
  [`Schedule`](https://aozame-io.github.io/najimu/components/dates#a-schedule) whose events can be moved and resized, a
  [`Dashboard`](https://aozame-io.github.io/najimu/components/dashboards) and [`FileBrowser`](https://aozame-io.github.io/najimu/components/files). `DataTable`
  [sorts and filters](https://aozame-io.github.io/najimu/components/data#sorting-and-filtering) by itself
- For media: [pictures, galleries, carousels and video](https://aozame-io.github.io/najimu/components/media), [a music player](https://aozame-io.github.io/najimu/components/music),
  [`useMedia` for your own player](https://aozame-io.github.io/najimu/components/playback), and [cropping and profile pictures](https://aozame-io.github.io/najimu/components/cropping)
- Tools: [parts for a color picker and a palette](https://aozame-io.github.io/najimu/components/colors), [clocks and timers](https://aozame-io.github.io/najimu/components/time),
  [a calculator](https://aozame-io.github.io/najimu/components/calculator), [an on-screen keyboard](https://aozame-io.github.io/najimu/components/keyboard) and
  [`Frame`](https://aozame-io.github.io/najimu/components/frames), which shows another page and talks with it
- For the page: [a side panel at the end, and navigation that folds to icons](https://aozame-io.github.io/najimu/components/layout#the-page-around-an-app),
  [error pages](https://aozame-io.github.io/najimu/components/feedback#a-page-that-cannot-be-shown), [downloads](https://aozame-io.github.io/najimu/components/feedback#downloads) and
  [a line between pages](https://aozame-io.github.io/najimu/components/feedback#between-pages)
- For phones: [a sheet from the bottom, main pages at the bottom, and actions behind a row](https://aozame-io.github.io/najimu/phones)
- [The same props for loading, errors and trying again](https://aozame-io.github.io/najimu/components/feedback#loading-and-failing-inside-a-component) in
  all components that show fetched content
- [Screens to copy](https://aozame-io.github.io/najimu/screens/): sign-in, settings, and 15 account emails
- [Icons](https://aozame-io.github.io/najimu/icons#styles) can be solid, two-tone and sharp, for a whole app or one by one
- [Pages without a build step and Claude artifacts](https://aozame-io.github.io/najimu/artifacts), and the typeface as `@soroe/ui/fonts.css`

Changed:

- The catalog's toolbar groups its tools by what they are for
- `afterEach` and the accessibility check [wait until animations have ended](./writing-tests/interaction-testing.md), as in
  Storybook
- `soroe test --coverage` writes paths relative to the project into `lcov.info`, as Vitest does
- Soroe UI is larger on touch screens: buttons are easier to press, and text fields use 16 px, so that an iPhone does not zoom in
- Soroe UI [moves](https://aozame-io.github.io/najimu/theming#motion) when something opens, closes or changes its place, but not for people who ask their
  system for less motion. A closed dialog or toast stays in the page for 0.15 seconds, so tests have to wait for it to go

Fixed:

- Opening a catalog that uses MSW again right away no longer leaves its stories blank
- `soroe test --changed` works in a project folder that is a link
- `soroe test` no longer reports "rendered nothing" for a story whose play function passed
- `soroe init` adds `@astrojs/compiler` to an Astro project
- Next.js: a save of an async server component shows without a reload
- A click on the toolbar at the moment of a save is no longer lost
- In a comparison, the side from before no longer comes and scrolls late
- Docs pages print without the table of contents, and a story is not cut in two at the end of a sheet
- Soroe UI: NVDA says whether a `Disclosure` with a heading is open, and says the close button of a toast once

## 0.0.5

Everything that came in the pre-release [0.1.0-alpha.7](#010-alpha7), listed below, is now in the default version. It
runs on Windows, and it has [Angular](./get-started/frameworks/angular.md) and the new components of Soroe UI.

If your app uses Soroe UI 0.0.4, some props have new names: see "Changed" under [0.1.0-alpha.7](#010-alpha7).

Added since 0.1.0-alpha.7:

- [The page with all components](./get-started/browse-stories.md#see-components-side-by-side) follows the [browser zoom](./addons/bundled/devtools.md#text-size-and-browser-zoom) of the Rendering menu, as it followed the
  text size
- The guide shows the features: 42 new screenshots in English, Japanese and Chinese, and 6 short videos

Changed:

- The toolbar shows the [render time](./configure/features-and-behavior.md#render-time) only when the catalog turns it on

Fixed:

- Story files with `#`, `?` or `%` in their names load in a built catalog
- One malformed entry in `argTypes` no longer removes the others, and `options` that is not a list no longer breaks the
  Controls panel
- A stories file without a default export is reported as an error, as in Storybook. Syntax errors in the index name their
  line and column
- Wrong CLI options are reported in one line, without a stack trace
- The addon panel is the tab panel of the selected tab for screen readers
- After the dev server restarts, a page that was left open loads itself again and gets the next saves
- A menu of the sidebar closes when you click the story
- The sidebar no longer says "No stories found" for a moment while the catalog opens

## 0.1.0-alpha.7

Added since 0.0.4:

- [Angular](./get-started/frameworks/angular.md): stories of Angular components, with the args table, decorators and the
  settings of the workspace
- Windows: `soroe build`, `dev` and `test` run on Windows, and `soroe test --changed` finds the changed stories there
- [Objects and arrays in Controls](./essentials/controls.md) are a tree, as in Storybook: edit a value in place, add and
  remove entries, or switch to the JSON text
- The Actions panel [opens the arguments of a call as a tree](./essentials/actions.md#opening-the-arguments), to the depth
  of `parameters.actions.expandLevel`
- The sidebar's search lists [what you opened recently](./get-started/browse-stories.md) while the field is empty
- A [catalog in `refs`](./sharing/composition.md) that cannot be loaded is named below the sidebar's tree, with a
  **Try again** button
- [`<Canvas withToolbar>`](./writing-docs/doc-blocks.md) has a button that renders the story from the start
- Soroe UI has 17 more components: [`ButtonGroup`](https://aozame-io.github.io/najimu/components/buttons#buttons-that-belong-together),
  [`ChoiceCard`](https://aozame-io.github.io/najimu/components/choosing#choices-as-cards), [`TreeSelect`](https://aozame-io.github.io/najimu/components/choosing#one-out-of-a-tree),
  [`Rating`](https://aozame-io.github.io/najimu/components/choosing#a-rating), [`TimeSelect` and `MonthSelect`](https://aozame-io.github.io/najimu/components/dates#a-time-or-a-month-from-a-list),
  [`AvatarGroup`](https://aozame-io.github.io/najimu/components/data#several-people), [`Stat`](https://aozame-io.github.io/najimu/components/data#numbers-that-matter),
  [`Timeline` and `RelativeTime`](https://aozame-io.github.io/najimu/components/data#what-happened-and-when), [`Highlight`](https://aozame-io.github.io/najimu/components/data#words-that-were-searched-for),
  [`ProgressCircle`](https://aozame-io.github.io/najimu/components/feedback#progress-as-a-ring), [`Splitter`](https://aozame-io.github.io/najimu/components/layout#two-parts-with-a-line-to-drag),
  [`AspectRatio`](https://aozame-io.github.io/najimu/components/layout#a-box-that-keeps-its-shape), [`ContextMenu`](https://aozame-io.github.io/najimu/components/overlays#the-same-actions-on-a-right-click),
  [`HoverCard`](https://aozame-io.github.io/najimu/components/overlays#a-card-below-a-link) and
  [`InlineEdit`](https://aozame-io.github.io/najimu/components/text-fields#text-that-is-changed-where-it-stands)
- Soroe UI has more props: [an icon or a unit in a `TextField`](https://aozame-io.github.io/najimu/components/text-fields#an-icon-or-a-unit-in-the-field),
  [the parts of a `Card`](https://aozame-io.github.io/najimu/components/layout#the-parts-of-a-card), a title and a close button for `Notice`, sizes for `Avatar`,
  `max` for `Breadcrumbs`, `text` for `Progress`, `shape` for `Skeleton`, and `disabled` for an item of `Tabs`

Changed:

- Soroe UI names the same thing the same way: `ListBox` takes `onSelect` instead of `onChange`, `ToolSelect` takes
  `labelled` instead of `showLabel`, and `ToolButton` takes `pressed` instead of `active`. `MenuCheckbox` is no longer
  exported: use a `MenuItem` with `checked`
- [Lit](./get-started/frameworks/lit.md): a template is drawn inside `<div id="root-inner">`, as in Storybook
- The package has about 320 files less: type declarations that your code never reads are no longer in it
- With `vite-plugin-dts` in the Vite config, a build no longer type-checks the whole project

Fixed:

- Vue and Svelte components keep their own state when you change a control
- In a built catalog, the code of a story shows the names of its components
- Vue's `<style module>` works, and so do Nuxt's `.client.vue` and `.server.vue` files
- Next.js: a `process.env.X` that is not set is `undefined`, and
  [`<Image src="/logo.svg" />`](./get-started/frameworks/nextjs.md) loads where the catalog is served under a folder
- The renderers of Next.js, TanStack, Nuxt and SvelteKit no longer leave out parts of the renderer they are built on
- An arg that throws when it is read no longer breaks the component while actions are recorded
- hono/jsx: an error no longer has the story before it next to it. Astro: the build goes on after a story that fails
- Soroe UI: date fields and calendars follow a value that is changed from outside, dates can be typed again in hono/jsx,
  `TimeField` gives no hydration error, a `UiProvider` inside another one uses the words of its own language, and the page
  behind an open `Dialog` does not scroll
- [Pin notes](./addons/bundled/pin-notes.md): a second pin on the same element no longer covers the first
- Projects in a folder with a space or a quote in its name build
- A signal sent to the `soroe` launcher alone, as process managers do, stops the dev server
- A link to a story far down a long sidebar keeps its row in view
- A story that throws `null` or `undefined` fails at once instead of timing out
- A code sample in an MDX page that imports through a Vite alias no longer breaks the build

## 0.0.4

Everything that came in the pre-releases [0.1.0-alpha.4](#010-alpha4), [0.1.0-alpha.5](#010-alpha5) and
[0.1.0-alpha.6](#010-alpha6), listed below, is now in the default version. [Soroe UI](https://aozame-io.github.io/najimu/) and its
[icons](https://aozame-io.github.io/najimu/icons) are part of it: `@soroe/ui` and `@soroe/icons` install without `@alpha`.

Update from 0.0.3: its dev server answers to any host name, and pages of other websites can read its
`index.json` and manifests. What changed is under "Changed" in [0.1.0-alpha.6](#010-alpha6).

Added since 0.1.0-alpha.6:

- [`soroe test --shard 2/4`](./writing-tests/in-ci.md#several-machines) tests the stories on several CI machines at once
- [`core.crossOriginIsolated`](./api/main-config.md) makes the dev server send the COOP and COEP headers, for stories that
  need `SharedArrayBuffer`

Changed:

- Builds [keep the docgen of components that come from a package](./writing-tests/in-ci.md#speed), such as a design
  system. From the second build on, a catalog with many of them builds in about a third less time
- The number on the Controls tab counts the rows that have a control, as in Storybook

Fixed:

- A play function that is cancelled stops at once, and the keys it presses no longer work as shortcuts of the catalog
- The browser's back and forward buttons no longer carry args over to another story
- A range control shows an initial value with decimals at its place
- When a catalog in `refs` does not answer, your own stories appear at once
- `soroe init` writes a sample that also renders with Vue, Svelte, Astro, Lit, Preact and hono, and writes the plugins and
  presets they need into the configuration

## 0.1.0-alpha.6

Added since 0.1.0-alpha.5:

- [Projects that use Vite](./configure/vite.md): `soroe dev`, `build` and `test` read the project's `vite.config.*`, with
  its aliases, `define`, `.env` files, CSS settings and plugins. `viteFinal` works as in Storybook
- [React Router](./get-started/frameworks/react-router.md) in framework mode, and
  [TanStack Router and TanStack Start](./get-started/frameworks/tanstack-react.md): route modules work in stories, each
  with a router of its own
- [Vitest on Node](./configure/vite.md#vitest): `@soroe/soroe/vitest` works with a plain `npx vitest`
- [Components side by side](./get-started/browse-stories.md#see-components-side-by-side): a page with every component
  drawn live, which follows the toolbar's theme, language, background and viewport
- [Draw](./addons/bundled/draw.md): a laser pointer, pens, shapes, text, an eraser, undo and redo over stories and docs
  pages, for reviews on a shared screen
- [Pin notes](./addons/bundled/pin-notes.md): point at an element, write what should change, and copy the notes as
  Markdown for a pull request or an AI agent
- The design over the story: lay an image or a Figma frame
  over the component, faded or as the difference (removed in [0.1.0-beta.2](#010-beta2))
- [Larger text and browser zoom](./addons/bundled/devtools.md#text-size-and-browser-zoom) in the Rendering menu, in the
  steps that browsers and phones offer
- `soroe test` runs every story in [each of its modes](./writing-tests/accessibility-testing.md#dark-mode-themes-and-languages),
  such as dark or another language, with its play function and accessibility check
- `soroe test` fails a story on an [unhandled error](./writing-tests/interaction-testing.md#unhandled-errors), also when
  the story has no play function
- [Visual tests](./writing-tests/visual-testing.md#what-is-captured) wait while something visible has `aria-busy="true"`,
  and catch a faint color change that covers an area
- [Docs pages in more than one language](./writing-docs/autodocs.md#in-more-than-one-language): descriptions, titles and
  MDX pages follow the language of the toolbar
- For AI agents: [a built catalog as an MCP server](./ai/mcp.md#a-built-catalog), subcomponents in `docs show`, and
  [test results](./ai/tools.md#testing-stories) with the file and line of a failure and the story's console output
- Soroe UI has [the page around an app](https://aozame-io.github.io/najimu/components/layout#the-page-around-an-app),
  [toasts from anywhere](https://aozame-io.github.io/najimu/components/feedback#a-message-that-goes-away), links that
  [go through your router](https://aozame-io.github.io/najimu/components/navigation), a `busy` button, and a `name` for every control in a form
- Addons can draw a story inside another one with [`loadStory()` and `createElement()`](./addons/addons-api.md)
- The sidebar search has a button to clear it
- [`soroe test --changed`](./writing-tests/in-ci.md#only-what-changed) runs only the stories that your changes concern
- The [visual test report](./writing-tests/visual-testing.md#reading-the-results) shows a small change enlarged, and has
  a slider that lays the baseline and the new screenshot over each other
- The package ships its [type declarations](./writing-stories/typescript.md#type-checking), so your `tsconfig.json` needs
  no settings for Soroe
- [Controls](./essentials/controls.md) as in Storybook 11.1: `control: 'file'`, a "Set boolean" kind of button for an arg
  without a value, date with time, `table.subcategory` and `table.readonly`
- [Doc blocks](./writing-docs/doc-blocks.md): `<Canvas withToolbar>` and more options of `<Source>`
- [Vue](./get-started/frameworks/vue.md): `setup()` for plugins such as Pinia, named slots from args, and `defineModel`,
  slots and `defineExpose` in the args table

Changed:

- The dev server answers only to `localhost`, to addresses and to the name given with `--host`. Other names get a 403:
  list the name of a reverse proxy in [`core.allowedHosts`](./api/main-config.md#security). Pages of other websites
  cannot read its `index.json` and manifests
- `soroe build` stops when the output folder contains the project or holds story files, as with `-o .` or `-o src`
- `soroe test` [puts the page back between stories](./writing-tests/interaction-testing.md#the-page-between-stories): what
  a story left in `<body>`, in storage or in the scroll position no longer reaches the next one
- `soroe test <text>` exits 1 when the text matches no story, and `soroe index` when a story file cannot be indexed
- Tags, conditional args (`if`), the order of loaders and `mapping` follow Storybook more closely
- Automatic docs pages have no "Primary" heading over the first story, as in Storybook

Fixed:

- In a built catalog, the args table and the Code panel show the component's real name
- The Controls panel no longer breaks arg names in the middle when it is narrow
- A preview written as `definePreview({ tags: ['autodocs'] })` gives every component its docs page
- `soroe test --maxWorkers` with a value that is not a number ran no story and still succeeded. It takes a number or a
  share such as `50%`
- Visual test modes with names such as `ライト` and `ダーク` shared one baseline file. Their baselines get new file names
- Comments, strings and JSX text in a story file are no longer read as code, for example an `export const` in a comment

## 0.1.0-alpha.5

Added since 0.1.0-alpha.4:

- [A page with the stories a pull request changed](./sharing/compare.md#the-stories-that-changed), in the built catalog,
  with `soroe build --review <ref>`
- A device in the viewport menu keeps its size. Choose **Custom size** to [change it](./essentials/viewport.md#any-size)
- [Components in the visitor's language](./configure/features-and-behavior.md#language) on a first visit, with
  `componentLocale: 'browser'`
- A [toolbar](./get-started/browse-stories.md#toolbar) that never scrolls sideways: tools that do not fit are behind
  one button, a light and dark theme is switched with one press, and docs pages have the same toolbar as stories
- Addons can [add their own data to a build](./addons/writing-presets.md#adding-manifests) with `experimental_manifests`,
  and [story files of their own](./addons/writing-presets.md) with `stories`
- Addons can [show a story in a frame of its own](./addons/addons-api.md), stopped at any interaction, with `storyFrame()` and
  `walkPlay()`
- A search that shows thousands of stories, and a sidebar with all of them open, appear at once
- Soroe UI's [`Tree`](https://aozame-io.github.io/najimu/components/data) takes rows of your own and thousands of items
- `soroe test` runs the [play function](./writing-stories/play-function.md) to its end when the story renders again
  meanwhile, for example because it changes its own args with `useArgs`. The rest was skipped before, and the story passed
- [Visual tests](./writing-tests/visual-testing.md#what-is-captured) capture dialogs, menus and toasts in `<body>`
- [Docs pages](./writing-docs/autodocs.md) follow the light or dark theme of the catalog UI, and so does the page behind
  stories that follow it. The catalog no longer flashes white while it loads in the dark theme
- The background tool names the grays "Light gray" and "Dark gray", so that they are not taken for the
  [dark mode](./addons/bundled/dark-mode.md)
- [Your own look for Soroe UI](https://aozame-io.github.io/najimu/theming#your-own-colors): colors, corners, sizes and fonts as `tokens` of `UiProvider`,
  and a `size` and an `accent` for [one component](https://aozame-io.github.io/najimu/theming#change-one-component)
- [Stories that wait](./writing-tests/interaction-testing.md#choose-when-interactions-run) for you to run their
  interactions, with a switch in the Interactions panel
- Stories switch faster, and `soroe test` takes less time on machines with two CPU cores

Fixed:

- Components with a Japanese title no longer lose their props and stories in [manifests](./ai/manifests.md) and in the
  [MCP server](./ai/mcp.md)
- The [props table](./writing-docs/autodocs.md) reads props whose type parameters have defaults
- [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) mocks answer after every reload. Some requests reached the real network before
- The [themes menu](./essentials/themes.md) is on docs pages too, and the
  [pseudo-states](./addons/bundled/pseudo-states.md) menu stays open while you choose

## 0.1.0-alpha.4

Added since 0.0.3:

- [Search in docs and descriptions](./get-started/browse-stories.md#search-in-docs-and-descriptions): the sidebar's search
  also finds the text of MDX and Markdown pages, components, props and tags, and opens the page at that place
- [Soroe UI](https://aozame-io.github.io/najimu/), the components that Soroe's own screens are built with, for your React, Preact and hono/jsx
  apps, as the package `@soroe/ui`
- [Icons](https://aozame-io.github.io/najimu/icons) for the same three, one component each, as the package `@soroe/icons`
- [Compare each story before and after a change](./sharing/compare.md), with a slider, side by side, or as a difference
- [Any viewport size](./essentials/viewport.md#any-size): drag the edges of the preview, type the width and
  height, and keep the aspect ratio
- [Real devices](./essentials/viewport.md#device-lists) in the viewport menu, from phones to monitors
- [Device frames](./essentials/viewport.md#device-frame): see a story in a phone, a tablet, a laptop or a monitor
- [Device angle](./essentials/viewport.md#angle): turn the framed device by dragging it
- [Rulers](./essentials/measure-and-outline.md#rulers) in Measure: drag to measure, the gap between two elements, guide lines
- A [color picker](./essentials/color-picker.md) that names the matching CSS variables and the contrast
- [Phones and tablets](./get-started/browse-stories.md#phones-and-tablets): a bar at the bottom for the sidebar and
  the addon panel, and larger buttons on touch screens
- [The keyboard](./get-started/browse-stories.md) reaches everything in the catalog, from the arrow keys in the
  sidebar to the menus of [highlighted elements](./essentials/highlight.md)
- [Links to other pages](./writing-docs/mdx.md#links-to-other-pages) in MDX, written as `?path=/docs/…`
- A new typeface for the catalog UI, and [how to use your own fonts](./configure/theming.md#fonts)
- [`soroe build --check`](./api/cli.md#check-the-build) finds out whether the catalog builds, without writing files
- [Settings for your components](./configure/features-and-behavior.md#theme): their language, and light or dark, apart
  from the catalog UI
- Catalogs open and build faster, and search is quicker with thousands of stories

Fixed:

- After a story that never finishes, `soroe test` runs the rest of the stories

## 0.0.3

Everything that came in the pre-releases [0.1.0-alpha.1](#010-alpha1), [0.1.0-alpha.2](#010-alpha2) and
[0.1.0-alpha.3](#010-alpha3), listed below, is now in the default version.

Fixed since 0.1.0-alpha.3:

- Stories render in projects whose `tsconfig.json` sets `jsx` to `react`, or uses a `jsxFactory`

## 0.1.0-alpha.3

Changed since 0.1.0-alpha.2:

### The catalog's UI

- Larger text and icons, and a wider sidebar
- Toolbar lists such as the background and the viewport are one button each, and work with the keyboard
- In narrow windows, [the sidebar starts closed](./get-started/browse-stories.md#sidebar). There is always a
  button to open it again
- The sidebar opens and selects faster in large catalogs, and keeps the keyboard focus
- [Titles without a group](./configure/sidebar-and-urls.md#roots) come first in the sidebar
- Search looks at titles and story names only, no longer at tags, and finds `Forms/Button` as it is written

### Fixed

- [Args in the URL](./writing-stories/args.md#args-in-the-url) keep their type, and globals keep the values the link
  does not mention
- Args you removed stay removed after a remount or a saved file
- The locale menu and [`parameters.pseudo`](./addons/bundled/pseudo-states.md) work on docs pages
- `name`, `tags` and `play` of stories whose export name is not ASCII, such as `export const 通常`
- Args tables describe components imported through an index file

## 0.1.0-alpha.2

Added since 0.1.0-alpha.1:

- [A testing widget](./writing-tests/index.md#the-testing-widget) in the sidebar runs the tests of all
  stories, or of one row, with watch mode and coverage
- Story files you add while the dev server runs can be opened without a restart
- [Less and Stylus](./configure/styling-and-css.md#less-and-stylus)
- `<style lang="scss">` and other style languages
  [in Vue and Svelte components](./configure/styling-and-css.md#styles-in-vue-and-svelte-components)
- On the dev server, edits to a component inside a story's component, and to a Svelte component's
  `<style>`, show at once
- Nuxt: [your project's `nuxt.config`](./get-started/frameworks/nuxt.md#your-projects-nuxt), with its
  modules, layers and auto-imports
- A [DevTools addon](./addons/bundled/devtools.md): styles and contrast of the hovered element, dark mode,
  reduced motion, print styles and slow animations, and a Console panel
- [Controls on docs pages](./writing-docs/autodocs.md#args-table): change the first story's args where
  you read about them, also with the `<Controls>` block in MDX
- Lists of [passed and inconclusive checks](./writing-tests/accessibility-testing.md#seeing-the-problem) in
  the Accessibility panel
- [Device lists](./essentials/viewport.md#device-lists) for the viewport tool
- [`Story.run()`](./api/portable-stories.md#running-a-story) in unit tests, with loaders and the full play
  context
- [Private catalogs](./sharing/composition.md#private-catalogs), with a sign-in button in the sidebar
- An [RTL addon](./addons/bundled/rtl.md), for `storybook-addon-rtl`

## 0.1.0-alpha.1

Added since 0.0.2:

### In the catalog

- Save a value from the Controls panel to the story file, or make a new story from it (removed
  in [0.1.0-beta.1](#010-beta1))
- [Marks on the stories you changed](./get-started/browse-stories.md#sidebar), from the git diff, and a
  [menu on each sidebar row](./get-started/browse-stories.md#the-row-menu)
- Stories in an iframe of their own on docs pages, with
  [`docs.story`](./writing-docs/autodocs.md#customizing-the-page), and
  [`docs.codePanel`](./writing-docs/code-panel.md#hiding-the-tab) to hide the Code tab
- [Buttons on the addon panel](./get-started/browse-stories.md#addon-panel) that move it to the right
  side or hide it
- The UI in [Japanese and Simplified Chinese](./configure/features-and-behavior.md#language)
- `storySort` orders the sidebar by [the same rules](./configure/sidebar-and-urls.md) as Storybook 11

### Frameworks and styles

- [Stories written in Svelte](./get-started/frameworks/svelte.md#writing-stories-in-svelte)
  (`*.stories.svelte`)
- Args tables for [Svelte components and custom elements](./writing-docs/autodocs.md#docgen), and
  [arg names for the slots, parts and CSS properties](./get-started/frameworks/lit.md#args) of an element
- [Sass](./configure/styling-and-css.md#sass) and [PostCSS](./configure/styling-and-css.md#postcss)
- Next.js: [`next.config`](./get-started/frameworks/nextjs.md#nextconfig), Styled JSX, and
  [Google Fonts](./get-started/frameworks/nextjs.md#fonts) fetched at build time
- SvelteKit 3's `$app/env`, `$app/manifest`, and files in `static/`
  ([SvelteKit](./get-started/frameworks/sveltekit.md))
- React's [strict mode](./get-started/frameworks/react.md#strict-mode)

### Testing

- [Vitest runs per theme, locale or viewport](./writing-tests/integrations/vitest.md#once-per-theme-locale-or-viewport)
- [Unhandled errors](./writing-tests/interaction-testing.md#unhandled-errors) fail a story

### AI agents

- [`soroe tools`](./ai/tools.md), [agent skills](./ai/skills.md) and an [MCP server](./ai/mcp.md)

### Configuration and addons

- [`--config-dir`](./api/cli.md#a-config-folder) and [`--preview-only`](./api/cli.md#preview-only)
- [Story indexers](./api/main-config.md#story-indexers) and the
  [`security`](./api/main-config.md#security) option
- [Catalogs of your dependencies](./sharing/composition.md#catalogs-of-your-dependencies) are composed
  by themselves
- A bundled [MSW addon](./writing-stories/mocking-data-and-modules/mocking-network-requests.md). With
  0.0.2, install `msw-storybook-addon` as
  [its documentation](https://github.com/aozame-io/soroe/blob/v0.0.2/docs/writing-stories/mocking-data-and-modules/mocking-network-requests.md)
  describes
- [Tooltips and MDX blocks](./addons/bundled/tag-badges.md#tooltips) for tag badges
- [Addon code in the dev server](./addons/writing-presets.md#running-in-the-dev-server)
