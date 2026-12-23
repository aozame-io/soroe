/** @jsxImportSource #jsx */
import { ComponentIcon, FileTextIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Breadcrumbs, NavList, SkipLink, Steps, type NavItem } from '@soroe/ui/preact';

import { inEnglish } from './language';

type Args = { items: readonly NavItem[] };

/**
 * ページの行き先と、いまいる場所です。
 *
 * - いまのページには `aria-current` が付き、色・太さと、読み上げの両方で分かる
 * - `label` は、ページの中のほかの `nav` と区別できる言葉にする。「ナビゲーション」は要らない（役割として読まれる）
 * - `SkipLink` は `body` の先頭に置き、`to` に本文の `id` を書く。Tab キーで最初に出てくる
 */
const meta: Meta<Args> = {
  title: '部品/Navigation',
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
