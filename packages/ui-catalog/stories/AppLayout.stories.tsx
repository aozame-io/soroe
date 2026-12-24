/** @jsxImportSource #jsx */
import {
  BagIcon,
  ComponentIcon,
  FileTextIcon,
  ReceiptIcon,
  SettingsIcon,
  UserIcon,
} from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  AppLayout,
  BottomNav,
  Button,
  FormField,
  Heading,
  IconButton,
  NavList,
  Stack,
  TextField,
  type AppLayoutProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * The page around an app. One of it in `UiProvider` gives the background, the text, the bar at the top
 * and the pages at the side, so that an app begins without any CSS.
 *
 * - In a narrow window (up to 760px) the pages are in a `Drawer` that a button opens. Following a
 *   link closes it
 * - The content is in `<main>`. The first press of the Tab key shows a link that goes there
 * - `width` is how wide the content may get. For one small thing such as signing in, `width="s"`
 *   and `center`
 * - Without `title`, `actions` and `nav`, there is no bar
 * - `aside` is a second side at the end, beside the content: details, settings, a chat. Its button
 *   in the bar closes and opens it, and `asideLabel` names it
 * - For a phone: `tabs` takes a `BottomNav` with the few main pages, shown at the bottom of a narrow
 *   window only, and `back` puts a link to the level above at the start of the bar
 */
const meta: Meta<AppLayoutProps> = {
  title: 'Components/AppLayout',
  component: AppLayout,
  subcomponents: { BottomNav },
  args: {
    title: 'Coffee shop',
    actions: <IconButton icon={<SettingsIcon />} label="Settings" />,
    nav: (
      <NavList
        label="Pages"
        items={[
          { title: 'Orders', href: '#orders', current: true },
          { title: 'Products', href: '#products' },
        ]}
      />
    ),
    width: 'l',
    center: false,
    children: (
      <Stack>
        <Heading level={1}>Orders</Heading>
        <p>Nothing to send today.</p>
      </Stack>
    ),
  },
  argTypes: {
    title: { control: 'text' },
    actions: { control: false },
    nav: { control: false },
    tabs: { control: false },
    back: { control: false },
    children: { control: false },
    aside: { control: false },
    navWidth: { control: false },
    navCollapsible: { options: [false, true, 'rail'], control: 'inline-radio' },
    asideOpen: { control: false },
    asideWidth: { control: false },
    width: { options: ['s', 'm', 'l', 'full'], control: 'inline-radio' },
  },
};
export default meta;

export const Default: StoryObj<AppLayoutProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const skip = canvas.getByRole('link', { name: 'Skip to the content' });
    await expect(skip).toHaveFocus();
    await userEvent.click(skip);
    await expect(canvas.getByRole('main')).toHaveFocus();
  }),
};
/** As wide as a phone. The pages are behind a button. */
export const Narrow: StoryObj<AppLayoutProps> = {
  globals: { viewport: { value: 'mobile1' } },
};
/** In a narrow window the sides are in drawers, and the buttons of a wide window are not there. */
const isNarrow = (): boolean => matchMedia('(width <= 760px)').matches;
const details = (
  <Stack>
    <Heading level={2}>Order 1042</Heading>
    <p>Two bags of the house blend, to be sent on Friday.</p>
    <Button>Print the label</Button>
  </Stack>
);
/**
 * `aside` is beside the content, at the end. The button at the end of the bar closes it and opens
 * it again, and the content takes the room. It stays in the window while the content is scrolled.
 */
export const WithAside: StoryObj<AppLayoutProps> = {
  args: { aside: details, asideLabel: 'Details' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    if (isNarrow()) {
      await userEvent.click(canvas.getByRole('button', { name: 'Details' }));
      await expect(canvas.getByRole('dialog', { name: 'Details' })).toBeVisible();
      return;
    }
    const side = canvas.getByRole('complementary', { name: 'Details' });
    const button = canvas.getByRole('button', { name: 'Details', expanded: true });
    await userEvent.click(button);
    await expect(side).not.toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    await expect(side).toBeVisible();
  }),
};
/**
 * With `asideResizable` the edge can be dragged, from 240px to 640px. With the keys: Tab to the
 * edge, then the arrows, Home and End. `onAsideWidthChange` tells the width, to keep it for the
 * next visit.
 */
export const AsideResizable: StoryObj<AppLayoutProps> = {
  args: { aside: details, asideLabel: 'Details', asideResizable: true, defaultAsideWidth: 360 },
  play: inEnglish(async ({ canvas, userEvent }) => {
    if (isNarrow()) return;
    const edge = canvas.getByRole('separator', { name: 'Resize Details' });
    edge.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(edge).toHaveAttribute('aria-valuenow', '376');
    await userEvent.keyboard('{Home}');
    await expect(edge).toHaveAttribute('aria-valuenow', '240');
  }),
};
/** As wide as a phone. `aside` is in a `Drawer` that the same button opens. */
export const AsideNarrow: StoryObj<AppLayoutProps> = {
  args: { aside: details, asideLabel: 'Details' },
  globals: { viewport: { value: 'mobile1' } },
};
/** With `navCollapsible` the button of the menu is in a wide window too, and puts the pages away. */
export const NavCollapsible: StoryObj<AppLayoutProps> = {
  args: { navCollapsible: true },
  play: inEnglish(async ({ canvas, userEvent }) => {
    if (isNarrow()) return;
    const button = canvas.getByRole('button', { name: 'Menu', expanded: true });
    await userEvent.click(button);
    await expect(canvas.queryByRole('navigation', { name: 'Pages' })).toBeNull();
    await userEvent.click(button);
    await expect(canvas.getByRole('navigation', { name: 'Pages' })).toBeVisible();
  }),
};
const pagesWithIcons = (
  <NavList
    label="Pages"
    items={[
      { title: 'Orders', href: '#orders', icon: <FileTextIcon />, current: true },
      { title: 'Products', href: '#products', icon: <ComponentIcon /> },
    ]}
  />
);
/**
 * With `navCollapsible="rail"` the button of the menu folds the pages to a row of icons instead of
 * hiding them. The titles stay as the names and the tooltips of the icons, so give every item an
 * `icon`. With `navResizable` the edge of the pages can be dragged, from 180px to 480px, as that of
 * `aside`.
 */
export const Folded: StoryObj<AppLayoutProps> = {
  args: { nav: pagesWithIcons, navCollapsible: 'rail', navResizable: true },
  play: inEnglish(async ({ canvas, userEvent }) => {
    if (isNarrow()) return;
    const edge = canvas.getByRole('separator', { name: 'Resize Menu' });
    edge.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(edge).toHaveAttribute('aria-valuenow', '236');
    await userEvent.click(canvas.getByRole('button', { name: 'Menu', expanded: true }));
    const link = canvas.getByRole('link', { name: 'Products' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('title', 'Products');
  }),
};
const tabs = (
  <BottomNav
    label="Main pages"
    items={[
      { title: 'Orders', href: '?page=orders', icon: <ReceiptIcon />, current: true },
      { title: 'Products', href: '?page=products', icon: <BagIcon /> },
      { title: 'Account', href: '?page=account', icon: <UserIcon /> },
    ]}
  />
);

/**
 * As a phone app: the main pages are a bar at the bottom, which stays there while the page scrolls.
 * A wide window does not show it.
 */
export const Tabs: StoryObj<AppLayoutProps> = {
  args: { tabs },
  globals: { viewport: { value: 'mobile1' } },
};
/** A page below another one: the link at the start of the bar goes back up. */
export const Back: StoryObj<AppLayoutProps> = {
  args: {
    tabs,
    title: 'Order 1042',
    back: { href: '?page=orders', label: 'Back to the orders' },
    children: (
      <Stack>
        <Heading level={1}>Order 1042</Heading>
        <p>Two flat whites, to go.</p>
      </Stack>
    ),
  },
  globals: { viewport: { value: 'mobile1' } },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Back to the orders' })).toBeVisible();
  }),
};
export const SignIn: StoryObj<AppLayoutProps> = {
  // Only what is on the page: no bar, no pages
  render: ({ width, center }) => (
    <AppLayout {...(width === undefined ? {} : { width })} center={center === true}>
      <Stack>
        <Heading level={1}>Sign in</Heading>
        <FormField label="Email">{(control) => <TextField {...control} type="email" />}</FormField>
        <Button tone="primary">Sign in</Button>
      </Stack>
    </AppLayout>
  ),
  args: { width: 's', center: true },
};
