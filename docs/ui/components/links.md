# Link previews

Paste a link into a chat, a post or a wiki, and a card with a title and a picture appears. These components
are for both ends of that: what your page tells the others about itself, and the card in your own app.

- `LinkCard` shows a link that somebody pasted into your app
- `ShareTags` puts what your page says about itself into its `<head>`
- `ShareImage` is a ready design for the picture

```tsx file=src/Note.tsx live=130
import { LinkCard } from '@soroe/ui/react';

export default function Note() {
  return (
    <LinkCard
      href="https://www.example.com/beans"
      title="Coffee beans, roasted this morning"
      description="Two kinds from small farms, sent on the day they are roasted."
      siteName="Example Shop"
    />
  );
}
```

## What your page says

Give `ShareTags` the title and the whole address of the page. It has to be in the `<head>` of the HTML that
your **server sends**: the sites that read it run no JavaScript, so tags that an app adds in the browser are
never seen. In React 19 the component may stand anywhere in the page, and React moves the tags to the
`<head>`.

```tsx file=src/ProductPage.tsx
import { ShareTags } from '@soroe/ui/react';

export function ProductPage() {
  return (
    <main>
      <ShareTags
        title="Coffee beans, roasted this morning"
        description="Two kinds from small farms, sent on the day they are roasted."
        url="https://www.example.com/beans"
        image={{ src: '/beans.png', alt: 'A bag of coffee beans', width: 1200, height: 630 }}
        siteName="Example Shop"
        locale="en-US"
      />
      <h1>Coffee beans</h1>
    </main>
  );
}
```

- The page still needs its own `<title>` and `<meta name="description">`, which search engines read
- A path in `image.src` or `embed` is made whole with the address of the page. An address that no site could
  read, such as a `url` without `https://`, throws an error, because a missing card is easy to overlook
- In Next.js, use its own `metadata`, which writes the same tags
- `shareTags(info)` returns the elements as data, and `shareTagsHtml(info)` as text, for pages that no
  component draws

What appears depends on the place where the link is pasted:

| Place                                  | What it shows                                                                    |
| -------------------------------------- | -------------------------------------------------------------------------------- |
| X, Facebook, Slack, Discord and others | A card from these tags                                                           |
| Confluence Cloud                       | A Smart Link, from what the page says in public. Pages behind a login stay a URL |
| GitHub issues, pull requests, comments | A plain link, with no card for other sites                                       |

For GitHub, `shareMarkdown` writes the card as Markdown, the picture and the title linked to the page. Put
it behind a `CopyButton`:

```tsx file=src/ShareButton.tsx live
import { CopyButton, shareMarkdown } from '@soroe/ui/react';

const page = {
  title: 'Coffee beans, roasted this morning',
  url: 'https://www.example.com/beans',
  image: { src: '/beans.png', alt: 'A bag of coffee beans' },
};

export default function ShareButton() {
  return <CopyButton text={shareMarkdown(page)} label="Copy as Markdown" />;
}
```

Anyone who has the link sees the card, also in places where the link was passed on. Leave out what only
signed-in people may read, from the title, the description and the picture.

<!-- props: ShareTags -->

## The picture

`ShareImage` draws a picture of 1200 by 630 pixels, the size that fits most sites. The words choose their own
size, and what is too long is cut. Sites want a PNG or a JPEG, so something has to make one of it. With
Next.js, that is a file beside the page:

```tsx nocheck
// app/beans/opengraph-image.tsx
import { ShareImage } from '@soroe/ui/react';
import { ImageResponse } from 'next/og';

export const alt = 'Coffee beans, roasted this morning';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <ShareImage title="Coffee beans, roasted this morning" siteName="Example Shop" />,
    size,
  );
}
```

- With such a file, leave `image` out of `ShareTags`: Next.js writes the tags of the picture itself
- Elsewhere, [satori](https://github.com/vercel/satori) makes an SVG of the component, and a program such as
  resvg makes the PNG. Give satori the `fonts` you want: it has none of its own, and letters that are in no
  font, such as Japanese, need one that has them
- A browser can take a picture of it too: open a page that shows only `ShareImage` with a window of 1200 by
  630, for example with Playwright while you build
- `picture` puts a photo or a view of the page on the right. `logo`, `accent` and `theme` make it yours
- Sites keep the picture they have loaded. Give a new picture a new address, such as `/beans.2.png`

<!-- props: ShareImage -->

## The card in your app

`LinkCard` draws what it is given and asks nobody. The app asks for the page, on its server: a browser can
seldom read the pages of other sites. While it waits, `loading` keeps the place, and the address can be followed
already.

```tsx file=src/Attached.tsx live=320
import { CloseIcon } from '@soroe/icons/react';
import { IconButton, LinkCard, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Attached() {
  const [isAttached, setIsAttached] = useState(true);
  return (
    <Stack>
      <LinkCard href="https://www.example.com/beans" loading />
      {isAttached && (
        <LinkCard
          href="https://www.example.com/roastery"
          title="How we roast"
          description="A morning in the roastery, from the first bag to the last."
          siteName="Example Shop"
          target="_blank"
          rel="nofollow ugc"
          actions={
            <IconButton
              icon={<CloseIcon />}
              label="Remove the preview"
              onClick={() => setIsAttached(false)}
            />
          }
        />
      )}
    </Stack>
  );
}
```

- A page can call itself what it likes, so the host of the address always stands on the card
- Only web addresses and paths of your own site can be followed. An address with a script in it is no link
- The pictures come from the other site, which sees the network address of your reader but not on which page
  they are. To keep that too, load the pictures through your own server
- The addresses come from your users. Before your server asks for one, refuse those that lead into your own
  network, also after a redirect, and set a limit for time and size
- Below a message, it goes with [`ChatText`](./messaging.md), which finds the links in the text

<!-- props: LinkCard -->
