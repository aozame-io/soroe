/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Accordion, Disclosure } from '@soroe/ui/preact';

import { inEnglish } from './language';

type Args = { name?: string };

/**
 * Several `Disclosure`s of the same kind, such as frequently asked questions.
 *
 * - Each title is a heading (`level`), so screen reader users can jump from one to the next
 * - To keep only one open, give all of them the same `name`. Do not do this where people compare:
 *   opening one closes the other
 */
const meta: Meta<Args> = {
  title: 'Components/Accordion',
  component: Accordion,
  render: ({ name }) => (
    <Accordion>
      {['Can I change it later?', 'How do I cancel?'].map((title) => (
        <Disclosure key={title} level={3} title={title} {...(name === undefined ? {} : { name })}>
          Yes, on the settings page.
        </Disclosure>
      ))}
    </Accordion>
  ),
};
export default meta;

export const Default: StoryObj<Args> = {};
export const OneOpen: StoryObj<Args> = {
  args: { name: 'questions' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const [first, second] = canvas.getAllByText('Yes, on the settings page.');
    // Said to screen readers, also of the one that the browser closes by itself
    const states = () =>
      canvas.getAllByRole('heading').map((title) => title.parentElement?.ariaExpanded);
    await expect(states()).toEqual(['false', 'false']);
    await userEvent.click(
      canvas.getByRole('heading', { name: 'Can I change it later?', level: 3 }),
    );
    await expect(first).toBeVisible();
    await waitFor(() => expect(states()).toEqual(['true', 'false']));
    await userEvent.click(canvas.getByRole('heading', { name: 'How do I cancel?' }));
    await expect(second).toBeVisible();
    await expect(first).not.toBeVisible();
    await waitFor(() => expect(states()).toEqual(['false', 'true']));
  }),
};
