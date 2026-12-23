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
 * The page around an app. One of it in `UiProvider` gives the background, the text, the bar at the top
 * and the pages at the side, so that an app begins without any CSS.
 *
 * - In a narrow window (up to 760px) the pages are in a `Drawer` that a button opens. Following a
 *   link closes it
 * - The content is in `<main>`. The first press of the Tab key shows a link that goes there
 * - `width` is how wide the content may get. For one small thing such as signing in, `width="s"`
 *   and `center`
 * - Without `title`, `actions` and `nav`, there is no bar
 */
const meta: Meta<AppLayoutProps> = {
  title: 'Components/AppLayout',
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
/** As wide as a phone. The pages are behind a button. */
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
