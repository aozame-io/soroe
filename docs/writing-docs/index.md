# Writing docs

Stories already describe every state of a component. Docs pages put them in front of readers: a
component page shows its stories inline with their source, a table of args and the text you wrote in
comments. Free-form pages explain guidelines, design tokens or how to use a library.

| Page                            | When to use it                                                  |
| ------------------------------- | --------------------------------------------------------------- |
| [Autodocs](./autodocs.md)       | A page per component, generated from its stories and comments   |
| [MDX](./mdx.md)                 | A hand-written page that mixes Markdown, components and stories |
| [Markdown pages](./markdown.md) | Plain Markdown pages, no build step                             |
| [Doc blocks](./doc-blocks.md)   | The building blocks of component pages                          |
| [Code panel](./code-panel.md)   | How story source is shown, and how to change it                 |

Docs pages appear in the sidebar like stories and get URLs of the form
`?path=/docs/components-button--docs`. They are included in static builds.
