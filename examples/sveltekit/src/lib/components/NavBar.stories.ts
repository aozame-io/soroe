import NavBar from '$ui/NavBar.svelte';
import { assert, find, type Meta, type StoryObj } from 'web-catalog';

/** `$app/state` の `page` は `parameters.sveltekit.page` から来る（`$ui` は svelte.config.js の kit.alias）。 */
const meta = {
  title: 'components/NavBar',
  component: NavBar,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const OnBlog: Story = {
  parameters: { sveltekit: { page: { url: '/blog' } } },
  play: ({ canvasElement }) => {
    assert(
      find(canvasElement, '[aria-current="page"]').textContent === 'ブログ',
      '今のページが「ブログ」でない',
    );
  },
};
