# CSF

Fields of the default export (meta) and of story objects. Types: `Meta`, `StoryObj` and `Story` from
`@soroe/soroe`.

## Meta

| Field                                                                                                             | Meaning                                                    |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `title`                                                                                                           | Sidebar path. Default: from the file path                  |
| `component`                                                                                                       | The component the stories render and document              |
| `subcomponents`                                                                                                   | Related components, shown as args table tabs on docs pages |
| `id`                                                                                                              | Replaces the title in story ids, to keep URLs stable       |
| `includeStories`, `excludeStories`                                                                                | Export names (an array) or a regular expression            |
| `args`, `argTypes`, `parameters`, `decorators`, `loaders`, `beforeEach`, `afterEach`, `render`, `tags`, `globals` | Shared by every story of the file                          |
| `play`                                                                                                            | Play function for stories that have none                   |

## Story

| Field                                              | Meaning                                         |
| -------------------------------------------------- | ----------------------------------------------- |
| `name`                                             | Display name. Default: from the export name     |
| `args`, `argTypes`, `parameters`                   | Merged over the meta's and the preview's        |
| `decorators`, `loaders`, `beforeEach`, `afterEach` | Added to the meta's and the preview's           |
| `render`                                           | `(args, context) => …`                          |
| `play`                                             | `(context) => Promise<void>`                    |
| `tags`                                             | Added to the inherited tags; `!tag` removes one |
| `globals`                                          | Globals pinned for this story                   |

CSF 2 function stories (`export const A = (args) => …` with `A.args = …`) are supported.
For the factory form, see [CSF Factories](../writing-stories/csf-factories.md).

## Static analysis

Story files are indexed without running them. These must be written as literals for the sidebar to
see them: `title`, `id`, `tags`, `name`, `includeStories` and `excludeStories`. Everything else can be
computed.
