/** @jsxImportSource #jsx */
import { SettingsIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  AppLayout,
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
 * アプリの枠です。`UiProvider` の中に 1 つ置くと、背景・文字・上のバー・横の行き先が付くので、CSS を書かずに始められます。
 *
 * - 狭い窓（760px まで）では、行き先はボタンで開く `Drawer` に入る。リンクで移動すると閉じる
 * - 中身は `<main>` に入る。Tab キーを最初に押すと、そこへ飛ぶリンクが出る
 * - `width` は中身の幅の上限。ログインのように小さいもの 1 つなら、`width="s"` と `center`
 * - `title`・`actions`・`nav` を書かなければ、バーは出ない
 */
const meta: Meta<AppLayoutProps> = {
  title: '部品/AppLayout',
  component: AppLayout,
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
    children: { control: false },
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
/** スマートフォンの幅。行き先はボタンの中に入ります。 */
export const Narrow: StoryObj<AppLayoutProps> = {
  globals: { viewport: { value: 'mobile1' } },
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
