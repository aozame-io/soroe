# Pin notes

_Added after 0.1.0-alpha.5 ([what's new](../../whats-new.md))._

The pin notes addon is for looking through a design: point at an element in a story, write what should
change, and copy all notes as Markdown for a pull request, an issue or an AI agent.

![A numbered pin on a card in the canvas, and the Notes panel with the note, the element it is on and a Copy as Markdown button](../../images/pin-notes.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/pin-notes'] });
```

**Differs from Storybook:** Storybook has no such addon. The former `@storybook/addon-notes` showed text that was
written in the story file; for that, use [docs pages](../../writing-docs/index.md).

## Writing a note

1. Press the **Add a note** button in the toolbar (shortcut `N`).
2. Click an element. With the keyboard, move to it with `Tab` and press `Enter`. `Escape` cancels. The story does not
   get the click.
3. Write the note in the **Notes** panel, and press **Add note** or `Ctrl`/`⌘` + `Enter`.

The element gets a pin with the number of its note. The panel lists the notes of all stories, those of the current
story first. A click on the name of another story opens it.

## Handing the notes on

**Copy as Markdown** copies the notes of all stories. Each one says which element it is about, how large the
canvas was, and has a link to the story with the args and globals it had:

```md
### Button / Primary

`src/Button.stories.tsx`

1. The text is hard to read. Use the darker blue.
   - Element: `button.acme-btn` “Save”, `#storybook-root > button`
   - Canvas: 375×667, [Open the story](https://example.com/?path=/story/button--primary&globals=theme:dark)
```

The link has the address of the catalog you are looking at. Write the notes in a catalog that the others can open, not
on `localhost`, if they should follow it.

## Limits

- The notes are kept in your browser, for each address of a catalog. Nobody else sees them until you hand them on, and
  there are no replies: discuss them where you paste them.
- A pin finds its element by its place in the story: by a unique `id` or `data-testid` where there is one, else by its
  position among the other elements. After a change to the markup, a pin can be on another element. It is hidden when
  there is none.
- You can point at elements of the current story only, not at docs pages or at the other version in a
  [comparison](../../sharing/compare.md).
