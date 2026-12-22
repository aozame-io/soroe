# Layout

_Added after 0.0.3 ([what's new](../../whats-new.md))._

## Beside and below

`Stack` puts things below each other, and with `row` beside each other. No component has a margin of its own, so the space
always comes from here.

```tsx file=src/PageHead.tsx live
import { Button, Heading, Muted, Stack } from '@soroe/ui/react';

export default function PageHead() {
  return (
    <Stack row align="between">
      <Stack gap="s">
        <Heading level={1}>Orders</Heading>
        <Muted>24 since Monday</Muted>
      </Stack>
      <Button tone="primary">New order</Button>
    </Stack>
  );
}
```

A row goes on to the next line when there is no room, so it also works on a phone.

<!-- props: Stack -->

## Columns

`Grid` makes as many columns as fit. `Card` is a box around things that belong together.

```tsx file=src/Products.tsx live
import { Card, Grid, Heading, Stack } from '@soroe/ui/react';

const PRODUCTS = [
  { name: 'House blend', price: '$12' },
  { name: 'Dark roast', price: '$14' },
  { name: 'Decaf', price: '$13' },
];

export default function Products() {
  return (
    <Grid column="s">
      {PRODUCTS.map(({ name, price }) => (
        <Card key={name}>
          <Stack gap="s">
            <Heading level={3}>{name}</Heading>
            {price}
          </Stack>
        </Card>
      ))}
    </Grid>
  );
}
```

<!-- props: Grid Card -->

## Headings and lines

The size of a `Heading` follows from its `level`. Choose the level by where it is in the page, not by how large it should be. One
`level={1}` on each page, and none skipped.

`Separator` is a line between two parts. Often space, or a heading, does it better.

<!-- props: Heading -->

## Supporting text

`Muted` is for text that supports the text next to it. `VisuallyHidden` is read by screen readers and not shown. Use it where the eye sees something from the place
or from a picture.

<!-- props: VisuallyHidden -->

## Icons

Icons are a package of their own, `@soroe/icons`: [Icons](../icons.md) has the list, and how to use them in these components.
