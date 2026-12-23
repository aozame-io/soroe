/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  Button,
  Card,
  ErrorArt,
  ErrorPage,
  Grid,
  Link,
  Stack,
  type ErrorKind,
  type ErrorPageProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

const KINDS: readonly ErrorKind[] = [
  'notFound',
  'forbidden',
  'signedOut',
  'serverError',
  'maintenance',
  'offline',
  'busy',
  'loadFailed',
];

/**
 * A page, or a part of one, that cannot be shown.
 *
 * - `kind` picks the drawing and the words. The words come in the language of the `UiProvider`,
 *   and `title` and the text inside replace them
 * - Say what to do next, and give a way out in `actions`: try again, go back, sign in
 * - Do not blame the reader, and keep codes and stack traces out of the text: `code` and `details`
 *   are for those who report or look into it
 * - It needs no client JavaScript, so a server can send it for a 500, and a service worker for
 *   being offline
 */
const meta: Meta<ErrorPageProps> = {
  title: 'Components/ErrorPage',
  component: ErrorPage,
  subcomponents: { ErrorArt },
  args: { kind: 'notFound', code: '404' },
  argTypes: {
    kind: { options: KINDS, control: 'select' },
    level: { options: [1, 2, 3], control: 'inline-radio' },
  },
};
export default meta;

export const Default: StoryObj<ErrorPageProps> = {
  args: {
    actions: (
      <>
        <Button tone="primary">Back to the start</Button>
        <Button>Search</Button>
      </>
    ),
  },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(canvas.getByText('404')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Back to the start' })).toBeVisible();
  }),
};

/** Every `kind` with its own drawing and words. Change the language in the toolbar to read the others. */
export const Kinds: StoryObj<ErrorPageProps> = {
  render: () => (
    <Grid>
      {KINDS.map((kind) => (
        <Card key={kind}>
          <ErrorPage kind={kind} level={2} compact />
        </Card>
      ))}
    </Grid>
  ),
};

/**
 * Your own words, for what only your app knows: when it will be back, whom to ask. A link in the
 * text is fine.
 */
export const OwnContent: StoryObj<ErrorPageProps> = {
  args: { kind: 'maintenance', code: undefined },
  render: (args) => (
    <ErrorPage {...args} title="Back at 6:00" actions={<Button tone="primary">Look again</Button>}>
      We are moving the shop to a faster server. Orders you have placed are safe. News is on{' '}
      <Link href="#status">the status page</Link>.
    </ErrorPage>
  ),
};

/**
 * `details` holds the technical message. It stays folded, so the page reads the same for everyone,
 * and whoever reports the error can open and copy it.
 */
export const Details: StoryObj<ErrorPageProps> = {
  args: {
    kind: 'serverError',
    code: '500',
    actions: <Button tone="primary">Try again</Button>,
    details: 'TypeError: price is undefined\n    at total (cart.ts:12)\nRequest 8f3a-22c1',
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Details'));
    await expect(canvas.getByText(/price is undefined/u)).toBeVisible();
  }),
};

/**
 * `compact` is for a part of a page: the rest of the page still works, so the title is a `level`
 * below the page's own, and `alert` has it read out when it follows something the user did.
 */
export const PartOfAPage: StoryObj<ErrorPageProps> = {
  render: () => (
    <Card>
      <ErrorPage
        kind="loadFailed"
        level={2}
        compact
        alert
        title="The orders could not be loaded"
        actions={<Button>Try again</Button>}
      />
    </Card>
  ),
};

/**
 * `ErrorArt` is the drawing alone, for a layout of your own. It says nothing to screen readers, so
 * the words go beside it.
 */
export const DrawingAlone: StoryObj<ErrorPageProps> = {
  render: () => (
    <Stack row gap="l">
      <ErrorArt kind="offline" />
      <span>You are offline. Changes are kept on this device until you are back.</span>
    </Stack>
  ),
};

/** `fill` takes the height of the window and puts the message in its middle. */
export const WholeWindow: StoryObj<ErrorPageProps> = {
  parameters: { layout: 'fullscreen' },
  args: {
    kind: 'offline',
    code: undefined,
    fill: true,
    actions: <Button tone="primary">Try again</Button>,
  },
};
