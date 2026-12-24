/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { PageTools, type PageToolsProps, Stack } from '@soroe/ui/preact';

import { inEnglish } from './language';

const overlay = (name: string): Element | null => document.querySelector(`[data-soroe-${name}]`);

/** A page of an app with styles of its own, which follow the device. */
const SHOP = `.shop { --leaf: #1d7a46; --paper: #f6f1e4; --ink: #2b2a26; max-width: 32rem; padding: 1.5rem;
  color: var(--ink); background: var(--paper); border-radius: 0.75rem; transition: background 0.3s }
.shop h2 { margin: 0 0 0.5rem; font-size: 1.5rem }
.shop p { margin: 0 0 1rem; font-size: 1rem }
.shop button { padding: 0.5rem 1rem; font: inherit; font-size: 1rem; color: #fff; background: var(--leaf);
  border: 0; border-radius: 0.5rem }
.shop button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px }
@media (prefers-color-scheme: dark) { .shop { --paper: #26302a; --ink: #f1efe6 } }
@media print { .shop { background: none; border: 1px solid } .shop button { display: none } }`;

/**
 * A bar with tools for looking at the page an app draws: measure it, see the styles in use, pick a
 * color, change how it looks. For designers and reviewers, on a preview of the app before it goes out.
 *
 * - Measure shows margins, padding and sizes on hover, rulers with guide lines, distances by dragging,
 *   and the gap to another element while Alt is held
 * - Inspect styles shows the font, the colors with their contrast, spacing and CSS variables
 * - Pick a color takes any pixel in Chrome and Edge, and the color of an element in other browsers
 * - How it looks shows the page in the dark, with larger text, with less motion, with print styles, or
 *   as someone color blind sees it
 */
const meta: Meta<PageToolsProps> = {
  title: 'Components/PageTools',
  component: PageTools,
  render: (args) => (
    <Stack>
      <PageTools {...args} />
      <style>{SHOP}</style>
      <section className="shop">
        <h2>Your order is on its way</h2>
        <p>It arrives on Friday between nine and twelve.</p>
        <button type="button">Follow the parcel</button>
      </section>
    </Stack>
  ),
};
export default meta;

/** Turn a tool on, and move over the card. */
export const Default: StoryObj<PageToolsProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const measure = canvas.getByRole('button', { name: 'Measure' });
    await userEvent.click(measure);
    await expect(measure).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(overlay('ruler')).not.toBeNull());
    await userEvent.click(canvas.getByRole('button', { name: 'Inspect styles' }));
    await expect(measure).toHaveAttribute('aria-pressed', 'false');
    await expect(overlay('ruler')).toBeNull();
    await expect(overlay('inspect')).not.toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Inspect styles' }));
    await expect(overlay('inspect')).toBeNull();
  }),
};

/** Only the tools an app wants. */
export const OnlyMeasuring: StoryObj<PageToolsProps> = { args: { tools: ['measure'] } };
