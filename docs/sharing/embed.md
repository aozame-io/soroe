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

## Fit the iframe to the story

_Added after 0.1.0-alpha.9._

A story opened with `embed=true` tells the page around it how large it is, each time it is drawn and
when its size changes later. The page can be on any origin:

```html
<iframe id="buy" title="Button, primary"></iframe>
<script>
  const catalog = 'https://ui.example.com';
  const frame = document.querySelector('#buy');
  addEventListener('message', (event) => {
    if (event.origin !== catalog || event.source !== frame.contentWindow) return;
    if (event.data?.type !== 'soroe/story-size') return;
    frame.style.height = `${event.data.height}px`;
  });
  frame.src = `${catalog}/iframe.html?id=components-button--primary&viewMode=story&embed=true`;
</script>
```

The message is `{ type: 'soroe/story-size', id, width, height }`. `id` is the story, and `width` and
`height` are the smallest window that holds the story and the space around it, in CSS pixels. Set `src`
after the listener is there, or the first message can be missed.

- An element that fills its line, such as a `div` or a form, is as wide as the iframe, so `width` only
  helps for stories that keep their own width, such as a button
- A story as high as its window (`100vh`) has no height of its own. Give its iframe a fixed height
- Docs pages do not send it

Any page that embeds the story gets these numbers, and nothing else of the story.

## In a sandboxed iframe

_Added after 0.1.0._

Stories also show in an iframe whose `sandbox` leaves out `allow-same-origin`, where the browser gives a page no
storage, no cookies and no service workers:

```html
<iframe
  sandbox="allow-scripts allow-forms"
  src="https://ui.example.com/iframe.html?id=components-button--primary&viewMode=story&embed=true"
  title="Button, primary"
></iframe>
```

- The host of the catalog must send `Access-Control-Allow-Origin: *`, or the browser refuses its scripts. GitHub Pages
  does. `soroe dev` and `soroe preview` do not
- `localStorage` and `sessionStorage` keep what a story saves only until the iframe is loaded again. The console says so
  when something is saved. `document.cookie` stays empty
- [Mocked requests](../writing-stories/mocking-data-and-modules/mocking-network-requests.md#without-a-service-worker) are
  answered inside the page
- IndexedDB and the Cache API are not replaced: a component that uses them has to handle the error
- This is for single stories and docs pages. The full catalog (`index.html`) does not work in such an iframe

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
