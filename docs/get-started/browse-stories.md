# Browse stories

The catalog has four areas: the **sidebar** on the left, the **canvas** in the middle, the
**toolbar** above the canvas and the **addon panel** below it (or to its right).

![The catalog: a sidebar of components, a dashboard story in the canvas, the toolbar above it and the Controls panel below](../images/overview-light.png)

## Sidebar

![The sidebar showing only new and modified stories: QuantityPicker with a plus, StatCard with dots on its stories](../images/changed-stories.webp)

The sidebar lists every component and its stories, grouped by the slashes in their titles
(`Components/Forms/TextField`). Top-level groups can be shown as section headings ("roots") or as
folders; see [Sidebar & URLs](../configure/sidebar-and-urls.md).

- **Search** with `⌘ K` / `Ctrl K`, or with the button at the top of the sidebar. It opens
  [a window](#search-in-docs-and-descriptions) that finds components, stories, docs pages and the text in them.
- **Filter components** with the field below it. Only the components stay whose name, or the name of a
  group above them, has every word you type, in any order (`forms button`, `Forms/Button`). It does not look at story names;
  the search does. `Enter` opens the first story left, and `Escape` clears the field.
- **Filter by tag** with the button next to that field. Include or exclude tags, or use the
  built-in filters for docs pages, stories with a play function and tests. The selection is kept in
  the URL (`tags=`), so you can share a filtered view.
- **Docs pages** appear as the first entry of a component when it has one (see
  [Autodocs](../writing-docs/autodocs.md)), and standalone Markdown or MDX pages appear where their
  title puts them.
- **Tests** written with `.test()` appear under their story (see
  [CSF Factories](../writing-stories/csf-factories.md#tests-attached-to-a-story)).
- **Changed stories** (dev server in a git repository): stories of components you changed since the last
  commit get a mark, also when only a style sheet changed. A **+** marks a new story (a new story file, or a story that was not in the catalog when the dev server started or at the last commit), and **Changed only** under
  the filter field shows only the new stories and those of the components you edited (marked with a dot while
  it is chosen). Stories that show a changed component inside something else count as related: the status filter lists
  them, without a mark in the tree. The marks follow your edits and commits as you work.
- **Tests** run from the [testing widget](../writing-tests/index.md#the-testing-widget) at the bottom
  (dev server only).
- The gear menu next to the title opens the **About** page, the **Keyboard shortcuts** page, the
  [**Language**](../configure/features-and-behavior.md#language) and
  [**Theme**](../configure/features-and-behavior.md#theme) of the UI and of your components, and the layout toggles.

## Search in docs and descriptions

![The search window after typing "milestone": two results from docs pages on the left, and the page of the chosen one on the right, with the word marked](../images/search.webp)

<video src="../images/search.mp4" controls muted loop playsinline preload="metadata" aria-label="Typing &quot;milestone&quot; in the search window and opening a result: the docs page opens at that place with the word marked"></video>

Added after 0.0.3. The window with a preview was added after 0.1.0-beta.2 ([what's new](../whats-new.md)).

The window first lists the components, stories and docs pages whose names have every word you type, in any
order. Below them is what the search found in:

- Markdown and MDX pages, section by section;
- component names and descriptions;
- the names and descriptions of props;
- story descriptions, and your own tags.

Choose a result with the arrow keys, and the right side of the window shows its story or page. Play functions do not run
there, and stories of a [composed catalog](../sharing/composition.md) have no preview. `Enter` or a click opens
the result: a docs page at the place that was found, with the words marked. A component without a docs page opens its first
story. `Escape` closes the window.

Open the window again to go on with your last search. With nothing typed, it lists what you opened recently, one row
per component, as Storybook does. The bin button clears that list. On a phone, the window fills the screen and has no preview.

A result has every word you type, in the text or in the title: `button size` finds the `size` prop of
Button. Upper and lower case, and full-width and normal letters (`Ａ` and `A`), are the same, and a word
can be part of a longer one, so Japanese and Chinese need no spaces.

The search reads the source files of your pages and stories. It does not find text that a component
draws, values that code computes, or the code of your stories. The texts are in
`soroe-search.json`, which the browser downloads with the first search.

**Differs from Storybook:** Storybook's search looks at names only.

## See components side by side

_Added after 0.1.0-alpha.5 ([what's new](../whats-new.md))._

![The grid page: small previews of every component, grouped as in the sidebar, with size buttons at the top](../images/grid.webp)

The grid button next to the catalog's name opens a page with all components, each drawn live from its
first story. Click one to open the story; the browser's back button takes you back to the same place. The grid button is
highlighted while the page is open. Press it again to go back to the story you had open.

The toolbar works on all of them at once: change the theme, the language, the background or the
[viewport](../essentials/viewport.md), and every component follows. Tools that need one story, such as
the rulers, are disabled there.

Each group has a heading that closes and opens it, with the number of components in it. **Expand all** and **Collapse all**
at the top do that for every group. Your browser remembers which groups are closed.

At the top of the page, choose:

- a name to filter by. Every word you type must be in the name of the component, the story or the group. A component whose name does
  not match is drawn from its first story that does: `disabled` shows each component that has such a story, in that state. Closed groups
  open while you search;
- one group of the sidebar, or all of them;
- **Components**, or **Stories** to see every story under its component;
- **Cards**, or **List** for one line per component with a small preview, its name and its group;
- the size of the previews: **Small**, **Medium** or **Large**. The zoom buttons of the toolbar change it, too;
- **Changed only**, when the catalog knows [what changed](../sharing/compare.md#the-stories-that-changed).

![The same page as a list: a line for each component with a small preview, its name and its group](../images/grid-list.webp)

The list (added after 0.1.0-beta.2) puts the names below each other, which makes them easier to look through. Its previews are live, too: they follow the toolbar's theme,
language and other choices. Groups, the filter by name and the tag filters work as with the cards. Your browser remembers which of the two you chose,
and a size for each of them.

A component that does not fit into its cell is drawn smaller, and one that is much larger shows its top. The page shows
what the [tag and status filters](#sidebar) of the sidebar leave, and its address (`?path=/grid/`, or
`?path=/grid/Components` for one group) can be shared with the globals in it.

Play functions do not run in the grid. Only the components near the visible part are drawn, so a
catalog with hundreds of them opens as fast as a small one. Stories of
[composed catalogs](../sharing/composition.md) are not in it.

**Differs from Storybook:** Storybook has no such page.

## Canvas

The canvas is an iframe that renders the selected story. It is the same page you can open on its own
or embed elsewhere (see [Embed](../sharing/embed.md)), so the story runs exactly as it would in
isolation.

## Toolbar

From left to right, the toolbar holds the tools that change how the canvas is shown:

- zoom in, zoom out, and the zoom there is now, which you press to reset it;
- the [background](../essentials/backgrounds.md) and grid;
- the [outline](../essentials/measure-and-outline.md) tool;
- the [viewport](../essentials/viewport.md) size and rotation;
- the accessibility vision simulator;
- the [rulers and measure](../essentials/measure-and-outline.md) tool and the [color picker](../essentials/color-picker.md);
- toolbar menus from your [globals](../essentials/toolbars-and-globals.md), such as a theme or locale;
- on the right: the [render time](../configure/features-and-behavior.md#render-time) in milliseconds, when the catalog
  turns it on;
- also on the right: reload the story (remount), full screen, open the canvas in a new tab, copy the story link and,
  on the dev server, open the story file in your editor.

Tools that do not fit are behind the **…** button at the end, the less often used ones first, so the
toolbar never scrolls sideways. The button is highlighted while one of the tools behind it is on. When
the toolbar also switches the theme, the background and the grid are always behind this button. This way of fitting,
and the same toolbar on docs pages, were added after 0.1.0-alpha.4 ([what's new](../whats-new.md)).

A docs page has the same toolbar. Tools that need a single story, such as the viewport, stay in their
place but are disabled.

## Addon panel

| Panel         | Shows                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Controls      | A form for the story's args ([Controls](../essentials/controls.md))                                                                   |
| Actions       | Calls of callback args such as `onClick` ([Actions](../essentials/actions.md))                                                        |
| Interactions  | Each step of the play function, with a step debugger ([Interaction tests](../writing-tests/interaction-testing.md))                   |
| Accessibility | axe-core results for the story, with `@soroe/addon-a11y` installed ([Accessibility tests](../writing-tests/accessibility-testing.md)) |
| Code          | The story's source, highlighted ([Code panel](../writing-docs/code-panel.md))                                                         |

Addons you install can add panels of their own, such as Design for a design file.

Tabs that do not fit are in the list of the » button after them, and the Controls table changes its
layout to fit the width of the panel.

The two buttons at the end of the tabs move the panel to the right side of the canvas (or back to the
bottom) and hide it. Drag the edge next to the canvas to resize it. Your browser remembers the place
and the size. To start every reader with the panel on the right, set
[`panelPosition`](../configure/features-and-behavior.md).

## Phones and tablets

_Added after 0.0.3 ([what's new](../whats-new.md))._

![The catalog on a phone: the story fills the screen, and a bar at the bottom opens the sidebar and the addon panel](../images/mobile.webp)

On a phone, or in a window up to 760 pixels wide on a tablet, the sidebar and the addon panel
start closed so that you see the story first. A bar at the bottom shows the name of the story:

- Tap the name to open the sidebar. It closes when you pick a story, tap beside it, or tap its close button.
- Tap the button at the end of the bar to open the addon panel above the bar. Drag its top edge to resize
  it. When you turn the phone on its side, the panel moves beside the canvas.
- Tools that do not fit in the toolbar are behind its **…** button.

What you open or close here does not change the layout of a wide window.

On a computer, the sidebar stays on the left however narrow the window is. The sidebar button at the top
left hides it and shows it again. In a window up to 760 pixels wide, the addon panel is always below the canvas.

On touch screens, tablets included, buttons and sidebar rows are larger, and the ⋯ button of a sidebar row
is always visible.

## The row menu

In the dev server, the ⋯ button of a sidebar row opens a menu: open the file in your editor, copy the
name of the story, and expand or collapse everything in a section. It also runs the tests of the stories in
the row.

## Keyboard shortcuts

![The Keyboard shortcuts page, with a field for each command](../images/shortcuts.webp)

The defaults follow Storybook's. On macOS they use ⌥ and ⌘, elsewhere Alt and Ctrl.

| Keys            | Action                                     | Keys              | Action                              |
| --------------- | ------------------------------------------ | ----------------- | ----------------------------------- |
| `⌥ S`           | Show or hide the sidebar                   | `⌥ ↑` / `⌥ ↓`     | Previous / next component           |
| `⌥ A`           | Show or hide the addon panel               | `⌥ ←` / `⌥ →`     | Previous / next story               |
| `⌥ D`           | Move the panel to the bottom or right      | `⌘ ⇧ ↑` / `⌘ ⇧ ↓` | Collapse / expand the whole tree    |
| `⌥ T`           | Show or hide the toolbar                   | `⌥ R`             | Remount the story                   |
| `⌥ F`           | Full screen (`Esc` leaves it)              | `⌥ ⇧ I`           | Open the canvas in a new tab        |
| `⌘ K`           | Search                                     | `⌥ ⇧ L`           | Copy the story link                 |
| `1` / `2` / `3` | Focus the sidebar / canvas / panel         | `⌥ ⇧ E`           | Open in editor (dev server only)    |
| `⌘ ,`           | About page                                 | `⌘ ⇧ ,`           | Keyboard shortcuts page             |
| `F6` / `⇧ F6`   | Move between the sidebar, canvas and panel | `⌘ ⇧ U`           | Open the row menu (dev server only) |

Change them on the Keyboard shortcuts page (`?path=/settings/shortcuts`): click a field and press the
new keys, or press `Backspace` to go back to the default. Your choices are saved in the browser.
`F6` cannot be changed.

Everything in the catalog works without a mouse (added after 0.1.0-alpha.3):

- **Sidebar tree**: `↑` and `↓` go through the rows, `→` opens a group or goes into it, `←` closes it
  or goes to its parent, `Enter` opens a story. `Tab` goes on to the row's menu button.
- **Edges of the sidebar and the panel**: focus the edge and press the arrow keys, with `⇧` for bigger
  steps. **Wide sidebar** and **Large addons panel** in the gear menu do the same without dragging.
- **Menus**: the arrow keys and first letters move, `Esc` closes the menu and goes back to its button.

## Light and dark

The catalog follows your operating system's light or dark setting. To brand it or force one scheme,
see [Theming](../configure/theming.md).
