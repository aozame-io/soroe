/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Button, PageProgress, Stack, type PageProgressProps } from '@soroe/ui/preact';

import { useEffect, useState } from '#jsx';

import { inEnglish } from './language';

/**
 * A line along the top of the window while the app goes to another page.
 *
 * - Put it once in the layout, and set `busy` from the router
 * - It shows after 0.3 seconds. A quick page shows nothing, and is not read to screen readers
 * - It does not say how far it is, as nobody knows. Where the amount is known, use `Progress`
 * - The page before stays. For one part of a page that is on its way, use `Loading`
 */
const meta: Meta<PageProgressProps> = {
  title: 'Components/PageProgress',
  component: PageProgress,
  args: { busy: true },
  // It goes to the top of its window: on the docs page each story needs one of its own
  parameters: { docs: { story: { inline: false, height: '120px' } } },
};
export default meta;

export const Default: StoryObj<PageProgressProps> = {
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Loading'));
  }),
};

function Going() {
  const [page, setPage] = useState(1);
  const [isBusy, setIsBusy] = useState(false);
  // Stands in for the router
  useEffect(() => {
    if (!isBusy) return undefined;
    const timer = setTimeout(() => {
      setPage((now) => now + 1);
      setIsBusy(false);
    }, 900);
    return () => clearTimeout(timer);
  }, [isBusy]);
  return (
    <Stack gap="l">
      <PageProgress busy={isBusy} label="Loading the page" />
      <p>Page {page}</p>
      <Button onClick={() => setIsBusy(true)}>Next page</Button>
    </Stack>
  );
}

/** The page before stays until the next one is there. */
export const BetweenPages: StoryObj<PageProgressProps> = {
  render: () => <Going />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Loading the page'));
    await expect(canvas.getByText('Page 1')).toBeVisible();
    await waitFor(() => expect(canvas.getByText('Page 2')).toBeVisible(), { timeout: 3000 });
    await waitFor(() => expect(canvas.getByRole('status')).toBeEmptyDOMElement());
  }),
};
