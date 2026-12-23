import { page } from '$app/state';
import type { Meta, StoryObj } from '@soroe/soroe';
import { formAction } from '@soroe/soroe/sveltekit/forms.mock';
import { goto, invalidateAll } from '@soroe/soroe/sveltekit/navigation.mock';
import { expect, waitFor } from '@soroe/soroe/test';

import Shell from './Shell.svelte';

const meta = { title: 'Rich/Shell', component: Shell } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Everything: Story = {
  beforeEach: () => {
    page.url = new URL('/posts/7', globalThis.location.origin);
    page.params = { id: '7' };
    page.data = { user: 'aki' };
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.getByTestId('env')).toHaveTextContent(
      'https://api.test https://api.test browser boolean b42',
    );
    await expect(canvas.getByTestId('route')).toHaveTextContent('/posts/7 7 aki');
    await expect(canvas.getByRole('heading')).toHaveTextContent('SHELL!');
    const card = canvasElement.querySelector('section') as HTMLElement;
    await expect(getComputedStyle(card).color).toBe('rgb(1, 2, 3)');
    await expect(getComputedStyle(card).paddingLeft).toBe('16px');
    await expect(getComputedStyle(canvas.getByRole('heading')).textDecorationLine).toBe(
      'underline',
    );
    await expect(canvas.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
    await expect(canvas.getByRole('link', { name: 'Post' })).toHaveAttribute('href', '/posts/7');
    for (const alt of ['imported', 'static']) {
      const img = canvas.getByAltText(alt) as HTMLImageElement;
      await waitFor(() => expect(img.naturalWidth).toBeGreaterThan(0));
    }
    await expect(canvas.getByText('end of SHELL!')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: /clicked/u }));
    await expect(canvas.getByRole('button', { name: 'clicked 1 / 2' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Go' }));
    await expect(goto).toHaveBeenCalledWith('/next');
    await userEvent.click(canvas.getByRole('button', { name: 'Refresh' }));
    await expect(invalidateAll).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByText('success')).toBeVisible();
    await expect(formAction).toHaveBeenCalledOnce();
  },
};
