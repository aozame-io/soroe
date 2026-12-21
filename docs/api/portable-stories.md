# Portable stories

Functions from `web-catalog` to use stories outside the catalog, typically in unit tests. A guide with a
full example is in [Stories in unit tests](../writing-tests/integrations/stories-in-unit-tests.md).

## `composeStories(module, options?)`

Takes a stories module (`import * as stories from './Button.stories'`) and returns an object with one
composed story per story export.

## `composeStory(story, meta, options?)`

Composes one story with its meta.

Options for both:

| Option          | Meaning                                                                      |
| --------------- | ---------------------------------------------------------------------------- |
| `defaultRender` | Render for stories without `render`; import it from `web-catalog/<renderer>` |
| `preview`       | Project annotations for this call, instead of the global ones                |
| `exportName`    | (`composeStory`) The export name, for the id and name                        |

A composed story is a function `(extraArgs?) => renderResult` with these properties: `id`,
`storyName`, `args`, `argTypes`, `parameters`, `tags`, and `play({ canvasElement, args? })`.

## `setProjectAnnotations(preview)`

Applies your preview file's annotations to every later `composeStories` call. Pass an array to include
addons' preview modules: `setProjectAnnotations([addonPreview, preview])`. A `definePreview()` result is
accepted as is.

**Not yet supported:** `story.run()`, `story.load()`, and the full play context (`canvas`,
`userEvent`, `mount`) for portable stories.
