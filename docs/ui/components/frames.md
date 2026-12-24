# Frames

## A page inside the page

`Frame` shows another page inside yours: a map, a video, a form from another site, a mail, a preview of what the user wrote. It is an
`<iframe>` that starts in a sandbox, has the size you ask for, and says so when the page is slow or does not come.

```tsx file=src/Letter.tsx live
import { Frame } from '@soroe/ui/react';

const LETTER = `
  <body style="margin: 0; padding: 16px; font: 16px/1.6 system-ui, sans-serif; color: #1f2328; background: #fff">
    <h1 style="margin: 0 0 8px; font-size: 20px">Your order is on its way</h1>
    <p style="margin: 0">It left our warehouse this morning and should arrive on Friday.</p>
  </body>`;

export default function Letter() {
  return <Frame title="The letter about your order" html={LETTER} fit />;
}
```

- `title` says what is in the frame, for screen readers. It has to be given
- `src` is the address of a page. `html` is HTML that you have as text: it becomes a page of its own, so its styles do not reach
  your app, its scripts do not run, and it cannot read your page
- The page loads when it comes near the screen. `loading="eager"` loads it with your page

<!-- props: Frame -->

## The size of a frame

A frame does not know how large the page inside is. Say one of these:

- `height`: a number of pixels, or any CSS length
- `ratio`: width by height, for a video or a map: `ratio={16 / 9}`
- `fit`: as tall as the page inside, also when that changes later (text that wraps, a picture or a typeface that comes late,
  something that opens). `height` is then the height until the page has said its own, so that your page does not jump; `minHeight`
  and `maxHeight` keep it in bounds
- `pageWidth`: the width the page inside is laid out at. Where the frame is narrower, the page is shown smaller instead of being
  squeezed, like a small picture of a wide page. It goes together with any of the three above

`fit` works by itself for `html`, and for pages of your own origin that you took out of the sandbox (`sandbox={false}`). Any other
page has to tell its height: it calls
`connectParent` once ([below](#calling-the-page-inside)). A page that does neither keeps the `height` you gave.

What `fit` cannot do:

- A page that stretches itself to its window (`body { min-height: 100vh }`) is never lower than the frame, so the frame grows with
  it but does not shrink again
- A page that is always a bit taller than its window (`min-height: 100vh` plus a margin) would make the frame grow for ever. The
  frame notices that after a few steps, goes back, and stays at that height
- The width is not fitted: a frame is as wide as the place you put it in
- A dialog or a menu that the page inside opens is cut at the edge of the frame. Give the frame the room, or let the page inside
  ask your page to show it ([calling each other](#calling-the-page-inside))

## What the page inside may do

The page inside is in a [sandbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe#sandbox). `sandbox`
lists what it may do:

- Without `sandbox`, a page of **another origin** runs its scripts and its forms as itself, with its own cookies and storage
  (`allow-scripts`, `allow-same-origin`, `allow-forms`). It cannot take your page to another address, open windows, start downloads
  or show `alert` dialogs
- Without `sandbox`, a page of **your own origin** runs its scripts and its forms, but not as itself (`allow-scripts`,
  `allow-forms`). For a page that you trust, say `sandbox={false}`
- Without `sandbox`, `html` may do nothing: no scripts, no forms, no links that open windows
- `sandbox={['allow-scripts', 'allow-popups']}` lists exactly what is allowed. `sandbox={false}` takes the sandbox away

```tsx file=src/Video.tsx
import { Frame } from '@soroe/ui/react';

export default function Video() {
  return (
    <Frame
      title="How to brew coffee"
      src="https://videos.example/embed/42"
      ratio={16 / 9}
      sandbox={['allow-scripts', 'allow-same-origin', 'allow-presentation', 'allow-popups']}
      allow="fullscreen; picture-in-picture"
    />
  );
}
```

Two things a sandbox does not do:

- A page of **your own origin** that may run scripts as itself (`allow-scripts` with `allow-same-origin`) can reach your page and
  take its sandbox off. So for your own pages `Frame` leaves `allow-same-origin` out, unless you list it. Never put HTML you did
  not write in a frame with both. A server does not know the address of your app: there an address with a host (`https://…`)
  counts as another origin, also when it is your own. Write the addresses of your own pages without the host (`/help`)
- `allow-scripts` without `allow-same-origin` gives the page an origin without a name. Many pages do not work then: the browser
  refuses their cookies and storage, and their own scripts unless the server allows any origin

`allow` hands on device features such as the camera or the full screen, and `referrerPolicy` says what the other site is told about
your page. Both are the attributes of `<iframe>`.

## Slow pages, and pages that do not come

While the page is on its way, the frame says "Loading" after a moment. When it has not come after `timeout` (15 seconds), the frame
says so, with a button to try again and a link that opens the address in a new tab. `fallback` replaces the words, and `timeout={0}`
waits for ever.

A browser does not tell your page why a frame stayed empty. A site that refuses to be framed (`X-Frame-Options`, or
`frame-ancestors` in its Content-Security-Policy) looks loaded to your page, while the user sees the browser's own message or
nothing. The frame can only know that a page is really there when the page says so: with `awaitLink`, the frame waits until the
page inside has called `connectParent`, and treats silence as a page that did not come. That needs a page you can change.

With a `poster`, nothing is loaded until the user presses its button, so the other site learns nothing about the visit before:

```tsx file=src/Map.tsx live
import { Frame } from '@soroe/ui/react';

const MAP = `
  <body style="margin: 0; display: grid; place-items: center; height: 100vh; font: 16px system-ui, sans-serif; background: #d7ebdd">
    The map would be here.
  </body>`;

export default function Map() {
  return <Frame title="the map" html={MAP} height={160} poster />;
}
```

`poster` is a picture to show behind the button, or `true` for the button alone.

## Calling the page inside

Two pages of different origins cannot touch each other. They can send messages, and a message can come from anywhere, so each side
has to check who it listens to. `useFrameLink` and `connectParent` do that, and let each page call the functions the other one
lists, as if they were its own `async` functions.

The page around, in your app:

```tsx file=src/Editor.tsx
import { Button, Frame, useFrameLink } from '@soroe/ui/react';
import { useState } from 'react';

/** What the page inside lets this page call. */
type Inside = { setTheme: (theme: 'light' | 'dark') => void; text: () => string };

export default function Editor() {
  const [saved, setSaved] = useState('');
  const link = useFrameLink<Inside>({
    // What the page inside may call here
    methods: { save: (text: string) => setSaved(text) },
    // Types are gone when the app runs: look at what really came
    accepts: (name, args) => name === 'save' && typeof args[0] === 'string',
  });
  return (
    <>
      <Button onClick={() => void link.remote.setTheme('dark')}>Dark</Button>
      <Button onClick={async () => setSaved(await link.remote.text())}>Read the text</Button>
      <Frame title="Editor" src="https://editor.example/embed" link={link} fit />
      <p>{saved}</p>
    </>
  );
}
```

The page inside, on the other site. `@soroe/ui/frame` has no framework and no styles in it:

```ts file=src/embed.ts
import { connectParent } from '@soroe/ui/frame';

/** What the page around lets this page call. */
type Around = { save: (text: string) => void };

const field = document.querySelector('textarea');

const parent = connectParent<Around>({
  // Which sites may frame this page and call it
  origin: 'https://app.example',
  methods: {
    setTheme: (theme: 'light' | 'dark') => {
      document.documentElement.dataset['theme'] = theme;
    },
    text: () => field?.value ?? '',
  },
  accepts: (name, args) => name === 'text' || args[0] === 'light' || args[0] === 'dark',
});

field?.addEventListener('change', () => void parent.remote.save(field.value));
```

How it works, and what it checks:

- The page inside says hello to its parent. Your page answers only a hello from the window of this frame and from the origin of its
  `src` (or the `origin` you give), and hands over a private channel. The page inside takes the channel only from its parent and
  only from an origin it lists. No other window can use or read that channel
- Only the functions in `methods` can be called, by their own names. `accepts` sees every call before it runs, and `false` refuses
  it. This is the place for a schema library
- Arguments and results are copied (`structuredClone`): plain data, dates, maps, typed arrays. Functions and DOM elements cannot be
  sent
- A call waits for the page inside to connect. Without an answer in `timeout` (10 seconds) it fails with a `FrameError` whose
  `code` is `timeout`; the other codes are `closed` (the page inside was loaded again), `unknown` (no such function), `refused`
  (`accepts` said no) and `failed` (the function threw; only its message crosses over). `isFrameError(error)` tells such an error from
  others
- A page inside that is loaded again connects again by itself
- `connectParent` also tells the height of the page, for `fit`. `height: false` turns that off

What it does not do:

- It does not make a page you do not control answer. The other page has to call `connectParent`
- A frame in a sandbox without `allow-same-origin` has no origin to check. Your page then knows only that the answer comes from the
  window of this frame, not which site is in it. A page that the frame moves on to can say hello as well. Send nothing secret to
  such a frame, and list in `methods` only what anyone in it may call
- `origin: '*'` on either side switches the origin check off. Use it only for pages where anyone may call the functions you list

Without the `Frame` component, `connectFrame(iframe, options)` from `@soroe/ui/frame` is the same link for an `<iframe>` that is
already on the page.

## Putting things into the page inside

`Frame` puts three things into the page inside: CSS (`css`), the theme (`theme`), and functions to run there (`scripts`).

```tsx file=src/Receipt.tsx
import { Frame, frameScript } from '@soroe/ui/react';

const CSS = `
  body { margin: 0; font: var(--soroe-text-m)/1.6 var(--soroe-font); color: var(--soroe-text); background: var(--soroe-surface); }
  .found { background: var(--soroe-accent-soft); }
`;

/** Runs in the page inside: `document` is that page, and only the arguments come along. */
function mark(word: string): void {
  for (const cell of document.querySelectorAll('td'))
    if (cell.textContent?.includes(word)) cell.classList.add('found');
}

export default function Receipt({ html, word }: { html: string; word: string }) {
  return (
    <Frame
      title="Receipt"
      html={html}
      height={320}
      sandbox={['allow-scripts']}
      css={CSS}
      theme
      scripts={[frameScript(mark, word)]}
    />
  );
}
```

- `css` is CSS for the page inside. It comes after the page's own CSS
- `theme` gives the page light or dark (`color-scheme`) and every `--soroe-*` token with the value it has where the frame is. The
  page uses them in its CSS, or in the `css` you give. When the theme changes, the page gets the new values
- `scripts` are functions made by `frameScript(fn, ...args)`. You write the function in your app, in TypeScript: it is checked and
  built with the app. Each one runs once in each page that comes into the frame
- `link.run(fn, ...args)` runs a function now, in a page from an address, and gives back what it returns:

```ts file=src/total.ts
import type { FrameLink } from '@soroe/ui/react';

export async function total(link: FrameLink): Promise<string> {
  const text = await link.run((id: string) => document.getElementById(id)?.textContent, 'total');
  return text ?? '';
}
```

A function goes into the page inside as its source text. So it sees only its arguments and what the page inside has: no imports
and no variables from around it. The arguments go as JSON.

How it gets in depends on the page:

- **`html`** is written with it. CSS and the theme always work. Scripts run only where `sandbox` has `allow-scripts`, and then the
  scripts of the HTML itself run too. A change of `css`, `theme` or `scripts` loads the HTML again
- **A page of your own origin that you took out of the sandbox** (`sandbox={false}`) gets it into its document
- **Any other page** is asked over the link, and takes only what it lists:

```ts file=src/widget.ts
import { connectParent } from '@soroe/ui/frame';

connectParent({ origin: 'https://app.example', takes: ['css', 'theme'] });
```

A page that lists nothing gets nothing, and `link.run` fails there with the code `unknown`.

What to keep in mind:

- `takes: ['scripts']` hands the page over to the origins in `origin`: they can do there whatever the page itself can. List it
  only for pages made to be driven by the page around them
- A page whose Content-Security-Policy does not allow `unsafe-eval` refuses functions sent to it
- TypeScript in a string is not turned into JavaScript in the browser. Write the function in the app
- Components cannot be drawn into the page inside
