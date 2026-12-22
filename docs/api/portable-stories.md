# Portable stories

Functions from `@soroe/soroe` to use stories outside the catalog, typically in unit tests. A guide with a
full example is in [Stories in unit tests](../writing-tests/integrations/stories-in-unit-tests.md).

## `composeStories(module, options?)`

Takes a stories module (`import * as stories from './Button.stories'`) and returns an object with one
composed story per story export.

## `composeStory(story, meta, options?)`

Composes one story with its meta.

Options for both:

| Option          | Meaning                                                                             |
| --------------- | ----------------------------------------------------------------------------------- |
| `renderer`      | The renderer module (`import * as renderer from '@soroe/soroe/react'`), for `run()` |
| `defaultRender` | Render for stories without `render`; comes with `renderer`                          |
| `preview`       | Project annotations for this call, instead of the global ones                       |
| `exportName`    | (`composeStory`) The export name, for the id and name                               |

A composed story is a function `(extraArgs?) => renderResult` with these properties: `id`,
`storyName`, `args`, `argTypes`, `parameters`, `globals`, `tags`, `run`, `load` and `play`.

## Running a story

_Added after 0.1.0-alpha.1 ([what's new](../whats-new.md))._

`await story.run(context?)` runs the whole story as the catalog does: loaders, `beforeEach`, render,
play function, `afterEach`, and the accessibility check when `parameters.a11y.test` is `'error'`. The
play function gets everything it gets in the catalog (`canvas`, `userEvent`, `mount`, `step`…).
`run()` rejects when any of it fails.

- It needs a DOM (a browser, happy-dom or jsdom) and the `renderer`.
- The story is rendered in a new element in `<body>`, or in the `canvasElement` you pass. It stays there
  until the next `run()` or `load()`, so you can go on with assertions.
- `context` replaces parts of the story's context. As in Storybook, `args` replaces all of the story's
  args: pass `{ args: { ...Primary.args, label: 'Other' } }` to change one.

To render with your own testing tools, use these:

- `await story.load()` runs the loaders and `beforeEach`; the component you render afterwards gets the
  loaded data.
- `await story.play({ canvasElement })` runs the play function against the element you rendered into
  (default: `<body>`). It is `undefined` on a story without one.

## `setProjectAnnotations(preview, options?)`

Applies your preview file's annotations to every later `composeStories` call. Pass an array to include
addons' preview modules: `setProjectAnnotations([addonPreview, preview])`. A `definePreview()` result is
accepted as is. `options.renderer` is the renderer of every story composed or run afterwards. Returns the
composed annotations, for example to call their `beforeAll`.
