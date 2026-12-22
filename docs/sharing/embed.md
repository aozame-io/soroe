# Embed stories

Each story can be shown on its own, without the catalog around it, by opening `iframe.html`:

```html
<iframe
  src="https://ui.example.com/iframe.html?id=components-button--primary&viewMode=story"
  width="100%"
  height="200"
  title="Button, primary"
></iframe>
```

Add `args=` and `globals=` in the same format as the catalog URL to choose a state, for example
`&args=label:Buy+now&globals=backgrounds.value:dark`.

Add `embed=true` to show a story without running its play function, as in Storybook.

## Embedding the catalog with a reduced UI

To embed the full catalog but hide parts of its interface, open `index.html` with these query
parameters (the same as Storybook's). They apply to that visit only and are not saved:

| Parameter         | Effect                                                         |
| ----------------- | -------------------------------------------------------------- |
| `full=1`          | Show only the canvas                                           |
| `nav=0`           | Hide the sidebar                                               |
| `panel=0`         | Hide the addon panel; `panel=right` / `panel=bottom` places it |
| `addonPanel=<id>` | Select a panel, for example `addonPanel=controls`              |
| `shortcuts=0`     | Turn keyboard shortcuts off                                    |

Other query parameters you add (such as `?theme=dark`) are passed on to `iframe.html`, where your
preview code can read them.

The dev server can only be embedded by pages on the same machine
([Security](../api/main-config.md#security)); a built catalog can be embedded anywhere. If you only need
embedded stories, `soroe build --preview-only` leaves the catalog UI out.

## Docs pages

Docs pages are rendered in the same `iframe.html` with `viewMode=docs`:
`iframe.html?id=components-button--docs&viewMode=docs`.
