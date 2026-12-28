# Screen flows

_In the current source, not on npm yet._

The flow addon draws how the screens of a feature follow each other. Its boxes are your real stories, so
the diagram changes when the screens do.

![A flow from the shop to the order, with a branch for a mistyped email](../images/screen-flow.png)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-flow'],
});
```

## Write a flow

Put a `*.flow.json` file in `src/`. It becomes a page in the sidebar, titled `<epic>/UX Flow`, or as its
`title` says:

```json
{
  "epic": "Order",
  "scenarios": [{ "id": "buy", "label": "Buy coffee" }],
  "nodes": [
    {
      "id": "shop",
      "data": {
        "label": "Shop",
        "stories": [{ "id": "pages-shop--default" }],
        "scenarios": ["buy"]
      }
    },
    {
      "id": "valid",
      "data": { "label": "Valid email?", "kind": "decision", "scenarios": ["buy"] }
    },
    { "id": "cancel", "data": { "label": "Cancel", "noStoryReason": "Planned for May" } }
  ],
  "edges": [
    { "id": "pay", "source": "shop", "target": "valid", "label": "Pay" },
    { "id": "stop", "source": "valid", "target": "cancel", "label": "No" }
  ]
}
```

The screens (`nodes`) and the moves between them (`edges`) are placed for you, from left to right.

| Key in a node's `data` | Meaning                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| `label`                | Name of the screen, above the box                                                           |
| `stories`              | Ids of the stories that show it. With more than one, a menu above the box switches          |
| `kind`                 | `'decision'` draws a diamond without a story: a branch the app takes without showing a page |
| `noStoryReason`        | Shown in the box while there is no story                                                    |
| `scenarios`            | Ids of the `scenarios` that pass here                                                       |

A story's id is the part after `/story/` in its address. A wrong one says so in its box, and a move to a node
that does not exist is reported when the catalog is built.

## Read a flow

- Click a screen to open its story.
- The buttons of the scenarios dim everything that a scenario does not pass. A move between two of its screens
  counts, unless the move has `scenarios` of its own in `data`.
- **Moves as a list**, below the diagram, has every arrow in words.

The stories follow the toolbar, such as the theme and the locale. Play functions run, one story after another, so a
story can show a screen as it is after a few clicks.

## Screen size

Every story is drawn in a window of 390 × 720, a phone. `x-screen` changes that, for the whole file or in the `data`
of one node:

```json
{ "epic": "Order", "x-screen": { "width": 1280, "height": 800 }, "nodes": [], "edges": [] }
```

## Diagrams from interactions

A component's generated docs page ends with an **Interaction flow** when its stories have
[play functions](../writing-stories/play-function.md). There is nothing to write: the addon plays the stories, stopping
after every interaction, and draws each new look of the page as a screen.

![The checkout: a mistyped email leads to an error, a right one to the address and then to the thanks](../images/interaction-flow.png)

- The arrows say what was typed and clicked, in the words on the page. Passwords are not shown.
- Stories that pass the same screen share its box, so two of them become one diagram that branches.
- The last screen of a story has the story's name.
- Interactions that change nothing you can see, such as a check, add no screen. Without any new screen there is no diagram.
- When a play function fails, the diagram ends there, and a line above it names the story and the error.

The stories play when you scroll to the diagram, one after another. A play function stays inside its story, so arrows
from one page of your app to another still need a `*.flow.json` file.

`parameters.flow` sets the size of the screens, or turns the diagram off, for a component or in `preview.ts` for all:

```ts nocheck
parameters: { flow: { screen: { width: 1280, height: 800 } } } // or { flow: { disable: true } }
```

Without it, screens are 390 wide and as high as the story needs, up to 720.

## Other folders

`flowGlob` says where the files are, from the project's root. The default is `src/**/*.flow.json`:

```ts nocheck
addons: [{ name: '@soroe/addon-flow', options: { flowGlob: 'flows/*.flow.json' } }];
```

**Differs from Storybook:** Storybook has no such page of its own. The files are those of the addon
[Story Flow](https://github.com/zigbang/storybook-addon-story-flow), so the same ones work in both. Of its features, coverage colors, tags,
the status, trigger highlighting and editing the layout are not drawn here.
