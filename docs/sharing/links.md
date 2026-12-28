# Links in other places

_Added after 0.1.0-alpha.8 ([what's new](../whats-new.md))._

When you paste a link into Slack, Discord, X or Confluence, they read the page behind it and show a card with its
title and picture. They run no scripts, so every link into a catalog looks the same to them. With `share` in the
config, the build adds a small page for each story that says which story it is:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  share: {
    url: 'https://ui.example.com/', // where the catalog will be
    pictures: true, // a picture of every story
  },
});
```

The "copy link" button in the toolbar then copies the address of that page, for example
`https://ui.example.com/share/components-button--primary.html`. Whoever opens it lands on the story in the catalog,
with the same args and globals. Links to `?path=/story/…` work as before.

| Option     | What it does                                                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `url`      | The whole address of the catalog. Without it, `share` does nothing, so a variable of your CI can turn it on                        |
| `pictures` | Takes a picture of every story while building. Default `false`                                                                     |
| `image`    | The picture for the catalog itself, its docs pages, and stories without one: an address, or `share.png` for a file in `staticDirs` |

- The pictures need Chrome, as [the tests](../writing-tests/index.md) do, and make the build longer. Turn them on where
  the catalog is published, and leave them off elsewhere
- A story that fails gets no picture of its own. The build names it and goes on
- The page is only used at the address in `url`. On your own machine, the button copies the address bar as before

## GitHub

GitHub shows no card for links to other sites. Use the "Copy as Markdown" button beside "copy link": it copies the
picture and the title, both linked to the story, for an issue, a pull request or a README.

## Who can see it

- The sites have to reach the catalog. Behind a sign-in or in a company network, a link stays a plain link
- Whoever has the link sees the title and the picture, and the sites keep a copy. Leave `pictures` off when the stories
  are secret
- After a change, a site may show the old picture for a while
