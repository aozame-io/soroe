import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Card from './Card.astro';

const meta = { component: Card, args: { title: 'hello' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  args: { slots: { default: '<p>body</p>' } },
  play: async ({ canvasElement: c }) => {
    await waitFor(() => expect(c.querySelector('h2')).toHaveTextContent('HELLO!'));
    const card = c.querySelector('.card') as HTMLElement;
    await expect(card.classList.contains('active')).toBe(false);
    await expect(card.classList.contains('with-footer')).toBe(false);
    await expect(c.querySelector('footer')).toBeNull();
    await expect(c.querySelector('.raw em')).toHaveTextContent('raw');
    await expect(c.querySelector('.frag')).toHaveTextContent('fragment');
    await expect(c.querySelector('.badge')).toHaveTextContent('Home|Blog|About');
    await expect(getComputedStyle(card).padding).toBe('12px');
    await expect(getComputedStyle(c.querySelector('h2') as Element).color).toBe('rgb(200, 0, 0)');
    await expect(getComputedStyle(c.querySelector('.badge') as Element).backgroundColor).toBe(
      'rgb(1, 2, 3)',
    );
    await expect(getComputedStyle(c.querySelector('.frag') as Element).textDecorationLine).toBe(
      'underline',
    );
  },
};

export const WithFooter: Story = {
  args: {
    active: true,
    accent: 'rgb(0, 0, 200)',
    slots: { default: '<p>body</p>', footer: '<b>foot</b>' },
  },
  play: async ({ canvasElement: c }) => {
    await waitFor(() => expect(c.querySelector('footer b')).toHaveTextContent('foot'));
    const card = c.querySelector('.card') as HTMLElement;
    await expect(card.classList.contains('active')).toBe(true);
    await expect(card.classList.contains('with-footer')).toBe(true);
    await expect(getComputedStyle(c.querySelector('h2') as Element).color).toBe('rgb(0, 0, 200)');
  },
};
