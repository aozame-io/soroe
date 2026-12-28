# Export

_Added after 0.0.5 ([what's new](../../whats-new.md))._

The export addon saves what the catalog shows as a file: a story or a docs page as a PNG, WebP, SVG or PDF,
and a built catalog as one ZIP archive. It runs in the browser, so it also works in a catalog that is
published as static files.

![The Save as a file menu, open under the toolbar, with PNG, WebP, SVG and PDF for the component and for the whole page, and a ZIP archive of the catalog](../../images/export.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/export'] });
```

**Differs from Storybook:** Storybook has no such addon.

## Saving a picture

Press the **Save as a file** button in the toolbar and pick a format:

| Format                            | What you get                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------- |
| **PNG picture**                   | Pixels at twice the size on screen                                               |
| **WebP picture**                  | The same pixels in a smaller file. Missing in browsers that cannot write WebP    |
| **SVG drawing (shapes and text)** | Rectangles, paths and text that a design tool can open and change                |
| **PDF (opens the print dialog)**  | One page of exactly the size of the picture. Choose "Save as PDF" as the printer |

Each format is there twice:

- **Component** is the box around everything that the story draws, with a margin of 16 px. Where the story
  paints no background, a PNG or WebP is transparent. A docs page has no single component, so it lacks this
  group.
- **Whole page** is the page of the story or the docs page from top to bottom, with the parts that are
  scrolled out of view. Where the page paints no background, it is white.

The file is named after the story, for example `components-button--primary.png`.

The picture shows the page as it is at that moment, with the theme, the viewport and the args that you have
set. That includes the state under the pointer: if the pointer rests on a button, the button is saved in its
hover style. Pick the format with the keyboard to avoid that.

## What an SVG leaves out

The SVG is drawn from the boxes, colors, borders, shadows, gradients, images and text of the page. It does not
wrap the page's HTML in a `<foreignObject>`, which design tools do not read. Text stays text: it names the
font of the page, so the tool that opens the file needs that font.

Some things have no plain shape. They are left out or drawn in a simpler way, and after saving, a note lists
the ones that the page had:

- Inset shadows, text shadows, and gradients other than linear ones
- Background images that repeat, and images that are not scaled to their box
- Rotated and skewed elements, and vertical text
- List markers other than bullets and numbers
- Fields that the browser draws itself, such as a date field or a range slider
- Line breaks that a text area adds to a long line
- Frames, videos and plug-ins, and a canvas with pictures from another site
- Images that the page may not read, because they come from another site

When the look matters more than the shapes, save a PNG.

## What a PNG or WebP leaves out

The browser has no way for a page to take a screenshot of itself, so the addon draws a copy of the page. The
copy differs from the screen in a few places:

- An image or font from another site is missing when that site does not allow other pages to read it (CORS)
- Buttons, checkboxes and other fields without styles of their own look plainer than on screen
- A page of more than 64 million pixels at twice its size is saved smaller

For pictures that must match the screen pixel by pixel, use [visual tests](../../writing-tests/visual-testing.md),
which take real screenshots.

## The catalog itself

A catalog built with `soroe build` and this addon has a third group, **This catalog**:

- **ZIP archive** downloads every file of the catalog as one `.zip`, named after the catalog's title
- **Into a folder…** writes the same files into a folder that you pick. Only browsers with access to folders
  (Chrome and Edge) show it

While it works, a bar at the bottom of the window shows how many files are done. **Cancel** stops it. After that no
archive is saved, but a folder keeps the files that were already written.

The build writes the list of files, `soroe-files.json`, next to `index.html`. It does so only when the addon
is on. The dev server has no files to hand out, so the group is missing there.

A browser does not run the scripts of a page that it opens from a folder. So a double click on the unpacked
`index.html` shows an empty page, as with Storybook. Serve the folder instead:

```sh
bunx @soroe/soroe preview -o .
```

The archive holds a `HOW-TO-OPEN.txt` that says the same.

## Limits

- The archive is put together in the browser's memory, and it cannot be larger than 4 GB. For a very large
  catalog, copy the output folder of the build instead.
- Saving many stories in one go is not there. Each file is one story or one page.
- A PDF goes through the browser's print dialog, so the browser decides how it writes text and images.
