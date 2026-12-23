/** @jsxImportSource #jsx */
import { ComponentIcon, FileTextIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Breadcrumbs, NavList, SkipLink, Steps, type NavItem } from '@soroe/ui/preact';

import { inEnglish } from './language';

type Args = { items: readonly NavItem[] };

/**
 * Where people can go, and where they are now.
 *
 * - The current page has `aria-current`: it can be seen by color and weight, and it is read out
 * - `label` tells this `nav` from the others on the page. Leave out "navigation", which is read as
 *   the role
 * - `SkipLink` goes first in `body`, with the `id` of the main content in `to`. It is the first
 *   thing the Tab key reaches
 */
const meta: Meta<Args> = {
  title: 'Components/Navigation',
  component: NavList,
  subcomponents: { Breadcrumbs, SkipLink, Steps },
  args: {
    items: [
      { title: 'Home', href: '#home', icon: <ComponentIcon /> },
      {
        title: 'Docs',
        href: '#docs',
        icon: <FileTextIcon />,
        items: [
          { title: 'Install', href: '#install', current: true },
          { title: 'Write a story', href: '#write' },
        ],
      },
    ],
  },
};
export default meta;

export const List: StoryObj<Args> = {
  render: ({ items }) => <NavList label="Guide" items={items} />,
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('navigation', { name: 'Guide' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Install' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  }),
};
/**
 * `compact` shows only the icons, for a narrow side. The titles are the names and the tooltips of
 * the icons, and the pages below others are left out. An item without an icon shows its first letter.
 */
export const IconOnly: StoryObj<Args> = {
  render: ({ items }) => <NavList label="Guide" items={items} compact />,
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Docs' })).toHaveAttribute('title', 'Docs');
    await expect(canvas.queryByRole('link', { name: 'Install' })).toBeNull();
  }),
};
export const Trail: StoryObj<Args> = {
  render: () => (
    <Breadcrumbs
      label="Breadcrumbs"
      items={[
        { title: 'Home', href: '#home' },
        { title: 'Docs', href: '#docs' },
        { title: 'Install' },
      ]}
    />
  ),
};
/**
 * With more levels than `max`, those in the middle fold into a button. The button opens a list of
 * them, so that every level stays in reach.
 */
export const Folded: StoryObj<Args> = {
  render: () => (
    <Breadcrumbs
      label="Breadcrumbs"
      max={3}
      items={[
        { title: 'Home', href: '#home' },
        { title: 'Docs', href: '#docs' },
        { title: 'Guide', href: '#guide' },
        { title: 'Components', href: '#components' },
        { title: 'Install' },
      ]}
    />
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole('link', { name: 'Docs' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: '2 more levels' }));
    await expect(canvas.getByRole('link', { name: 'Docs' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Guide' })).toBeVisible();
  }),
};
export const InSteps: StoryObj<Args> = {
  render: () => (
    <Steps
      label="Order"
      current="pay"
      items={[
        { id: 'address', title: 'Address' },
        { id: 'pay', title: 'Payment' },
        { id: 'check', title: 'Check' },
      ]}
    />
  ),
  play: inEnglish(async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole('listitem');
    await expect(first).toHaveTextContent('AddressDone');
    await expect(second).toHaveAttribute('aria-current', 'step');
  }),
};
export const Skip: StoryObj<Args> = {
  render: () => (
    <>
      <SkipLink to="content">Skip to content</SkipLink>
      <main id="content">The content.</main>
    </>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: 'Skip to content' })).toHaveFocus();
  }),
};
