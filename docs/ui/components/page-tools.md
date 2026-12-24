# Tools for looking at a page

`PageTools` is a bar for the preview of an app: whoever reviews it can measure the page, see the styles in use, pick a color, and see the
page as others will. They are the tools of Soroe's catalog, for a whole app. Nothing has to be installed in the browser, so they work on
the phone of a designer too.

## The bar

```tsx file=src/Preview.tsx live=300
import { Card, Heading, PageTools } from '@soroe/ui/react';

export default function Preview() {
  return (
    <>
      <PageTools />
      <Card>
        <Heading level={2}>Your order is on its way</Heading>
        <p>It arrives on Friday between nine and twelve.</p>
      </Card>
    </>
  );
}
```

- **Measure** shows the margin, border, padding and size of the element under the pointer. Drag to measure any distance, or hold
  <kbd>Alt</kbd> and move to another element for the gap between the two. Press a ruler to put a guide line there
- **Inspect styles** shows the font, the colors with their contrast, the spacing and the CSS variables of the element under the pointer
- **Pick a color** gives the color as HEX, RGB and OKLCH to copy, and the CSS variables that have it
- **How it looks** shows the page in the light or dark color scheme, with larger text, with less motion, with more contrast, with its
  print styles, with slower animations, or the way someone with another vision sees it

`tools` chooses which of them are there, and `onPick` tells the app which color was picked. All is put back once the bar goes.

The tools are for the people who make the app. Show them where only those look, for example:

```tsx nocheck
const PageTools = lazy(() => import('./PageTools'));

{
  import.meta.env.MODE === 'preview' ? <PageTools /> : null;
}
```

<!-- props: PageTools -->

## Without a framework

`@soroe/ui/page` has the same tools without the bar or a framework. Each starts with a call:

```ts nocheck
import { emulatePage, inspectPage, measurePage, pickColor } from '@soroe/ui/page';

const stopMeasuring = measurePage();
stopMeasuring();

const stopInspecting = inspectPage();
stopInspecting();

button.addEventListener('click', async () => {
  const picked = await pickColor();
  if (picked !== undefined) console.log(picked.hex);
});

const page = emulatePage();
page.apply({ colorScheme: 'dark', textScale: 1.5, vision: 'deuteranopia' });
page.stop();
```

- Buttons of your own that turn a tool on need `data-soroe-tools` on them or on an element around them. The tools then leave them alone
- `variablesWith` finds the CSS variables that have a color, and `formatColor` writes a color as HEX, RGB or OKLCH
- The tools speak English. `words` has other words by the English text: `measurePage({ words: { Close: '閉じる' } })`

## What to know

- Any pixel can be picked in Chrome and Edge on a computer. In other browsers it is the color of the element that is pressed, so not one
  inside a picture or a gradient
- The dark color scheme works for styles that follow the device (`prefers-color-scheme`). A page with a switch of its own keeps that
- A larger text size changes what is written in `rem`, `em` or `%`, as the setting of a browser does
- The browser does not let a page read style sheets of another origin, so their variables and media queries are left out
- What is inside an `<iframe>` is not looked at
