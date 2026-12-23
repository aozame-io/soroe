# Navigation

All links are real `<a href>` elements, so they open in a new tab and work with any router. Give `UiProvider` the function that changes
the page in your router, and no link loads the page anew:

```tsx nocheck
<UiProvider navigate={router.push}>
```

Links to other sites, to a new tab or with `rel="external"` stay with the browser. In Next.js, see [the installation](../install.md#nextjs-and-server-components).

## Links

```tsx file=src/Links.tsx live
import { Link, Stack } from '@soroe/ui/react';

export default function Links() {
  return (
    <Stack>
      <p>
        Read the <Link href="#terms">terms</Link> before you order.
      </p>
      <Link href="https://aozame-io.github.io/soroe/" target="_blank">
        Soroe (new tab)
      </Link>
    </Stack>
  );
}
```

<!-- props: Link -->

## The pages of an app

`NavList` shows them, with pages below pages. Mark the open one with `current`.

```tsx file=src/MainMenu.tsx live
import { FileTextIcon, SettingsIcon } from '@soroe/icons/react';
import { NavList } from '@soroe/ui/react';

export default function MainMenu() {
  return (
    <NavList
      label="Main menu"
      items={[
        { title: 'Orders', href: '#orders', icon: <FileTextIcon />, current: true },
        {
          title: 'Settings',
          href: '#settings',
          icon: <SettingsIcon />,
          items: [
            { title: 'Shop', href: '#settings-shop' },
            { title: 'Members', href: '#settings-members' },
          ],
        },
      ]}
    />
  );
}
```

With a menu before the content, put `<SkipLink to="content">Skip to content</SkipLink>` first on the page, and `id="content"` on the `<main>`.
It is only seen with the keyboard.

Where there is little room, `compact` shows only the icons. The titles stay as the names and the tooltips of the icons, and the pages
below others are left out. An [`AppLayout`](./layout.md#a-side-panel-at-the-end) that folds its pages does this by itself.

<!-- props: NavList NavItem SkipLink -->

## Where the page is

```tsx file=src/Crumbs.tsx live
import { Breadcrumbs } from '@soroe/ui/react';

export default function Crumbs() {
  return (
    <Breadcrumbs
      label="Breadcrumbs"
      items={[
        { title: 'Shop', href: '#shop' },
        { title: 'Orders', href: '#orders' },
        { title: 'Order 1042' },
      ]}
    />
  );
}
```

With more levels than `max`, those in the middle fold into a button that lists them: `max={3}` shows the top, the button and the last two.

<!-- props: Breadcrumbs -->

## Pages of a long list

`href` makes the address of each page, so the links work before your JavaScript does. With `onChange`, your app
changes the page itself.

```tsx file=src/Pages.tsx live
import { Pagination } from '@soroe/ui/react';
import { useState } from 'react';

export default function Pages() {
  const [page, setPage] = useState(4);
  return (
    <Pagination
      label="Pages"
      page={page}
      count={12}
      href={(to) => `?page=${to}`}
      onChange={setPage}
    />
  );
}
```

A server component of Next.js cannot give a function: write `href="?page={page}"` there.

<!-- props: Pagination -->

## Steps

```tsx file=src/Checkout.tsx live
import { Steps } from '@soroe/ui/react';

export default function Checkout() {
  return (
    <Steps
      label="Checkout"
      current="pay"
      items={[
        { id: 'address', title: 'Address' },
        { id: 'pay', title: 'Payment' },
        { id: 'check', title: 'Check' },
      ]}
    />
  );
}
```

<!-- props: Steps -->

## Views of one page

The `id` of `Tabs` and the `tabs` of `TabPanel` are the same. That ties the view to its tab:

```tsx file=src/OrderTabs.tsx live
import { Stack, TabPanel, Tabs } from '@soroe/ui/react';
import { useState } from 'react';

const VIEWS = [
  { id: 'items', title: 'Items' },
  { id: 'history', title: 'History' },
] as const;

export default function OrderTabs() {
  const [view, setView] = useState<'items' | 'history'>('items');
  return (
    <Stack>
      <Tabs id="order" label="Order" items={VIEWS} selected={view} onSelect={setView} />
      <TabPanel tabs="order" selected={view}>
        {view === 'items' ? 'Two coffees and a cake' : 'Ordered on December 22'}
      </TabPanel>
    </Stack>
  );
}
```

If each view should have an address of its own, they are pages: use a `NavList`.

An item with `disabled: true` stays in the row, but cannot be chosen, and the arrow keys pass it.

<!-- props: Tabs TabPanel -->

## Open and close

`Disclosure` hides details that only some readers want. `Accordion` puts several of them together. With the same
`name`, the browser keeps only one of them open. Both work without JavaScript.

```tsx file=src/Questions.tsx live
import { Accordion, Disclosure } from '@soroe/ui/react';

export default function Questions() {
  return (
    <Accordion>
      <Disclosure title="When will it arrive?" name="questions" open>
        In 2 to 3 days.
      </Disclosure>
      <Disclosure title="Can I send it back?" name="questions">
        Yes, within 30 days.
      </Disclosure>
    </Accordion>
  );
}
```

<!-- props: Disclosure -->
