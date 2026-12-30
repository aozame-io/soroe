import { page } from '$app/state';
import NavBar from '$ui/NavBar.svelte';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, within } from '@soroe/soroe/test';

/** `$app/state` の `page` は beforeEach で書く（Storybook 11 と同じ。`$ui` は svelte.config.js の kit.alias）。 */
const meta = {
  title: 'components/NavBar',
  component: NavBar,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {
  beforeEach: () => {
    page.url = new URL('/', globalThis.location.origin);
  },
};

export const OnBlog: Story = {
  beforeEach: () => {
    page.url = new URL('/blog', globalThis.location.origin);
  },
  play: async ({ canvasElement }) => {
    const current = within(canvasElement).getByRole('link', { current: 'page' });
    await expect(current).toHaveTextContent(/^ブログ$/u);
  },
};
