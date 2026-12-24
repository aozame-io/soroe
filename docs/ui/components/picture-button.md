# Save a part of the page as a picture

`PictureButton` saves an element of the page as a picture, or copies it: a chart for a report, a card to share. The picture is made in
the browser, and nothing is sent.

## The button

```tsx file=src/Report.tsx live=300
import { Card, Heading, PictureButton } from '@soroe/ui/react';

export default function Report() {
  return (
    <>
      <div id="report">
        <Card>
          <Heading level={2}>Seats sold this week</Heading>
          <p>201 of 300</p>
        </Card>
      </div>
      <PictureButton target="#report" name="seats" margin={16} />
    </>
  );
}
```

- **PNG** and **WebP** look like the page. They have two pixels for one of the page, which `scale` changes. Safari does not write WebP
- **SVG** has shapes and text that a design tool can take apart. It cannot show everything CSS paints, and the button says what is
  missing once the file is saved
- **Copy** puts a PNG on the clipboard

`actions` chooses which of them are there. With one, the button does it at once; with more, it opens a menu. `margin` keeps the shadow
of the element in the picture, and `background` puts a color behind it: without one, the picture is see-through where the element paints
nothing.

The button is never in the picture, also when it is inside of the element. Put `data-soroe-no-picture` on anything else that must stay
out. Its place stays empty.

<!-- props: PictureButton -->

## Without a framework

`@soroe/ui/picture` makes the same pictures without the button or a framework:

```ts nocheck
import { pictureOf, savePicture } from '@soroe/ui/picture';

const chart = document.querySelector('#chart');

// Saves chart.png
await savePicture(chart, 'chart', { margin: 16, background: '#fff' });

// The file, to send it or show it
const { blob, skipped } = await pictureOf(chart, { format: 'svg' });
```

`skipped` names what the element has and the SVG does not show, in English.

## What to know

- Pictures of another origin are in it only when their server lets the page read them (CORS). The others are left out
- An SVG names its fonts and does not hold them. Text looks the same only where the font is installed
- What is inside an `<iframe>` is not in the picture
- A very large element gets fewer pixels, as phones refuse a canvas of more than 4096 × 4096
