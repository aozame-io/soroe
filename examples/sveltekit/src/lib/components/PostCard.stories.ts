import { assert, find, type Meta, type StoryObj } from 'web-catalog';
import { goto } from 'web-catalog/sveltekit/navigation';

import PostCard from './PostCard.svelte';

/** `goto` は記録だけしてページを移らない。`$env/static/public` は .env の PUBLIC_* から。 */
const meta = {
  tags: ['autodocs'],
  title: 'components/PostCard',
  component: PostCard,
  args: {
    slug: 'hello-bun',
    title: 'Bun でカタログを作る',
    excerpt: '速くて軽いカタログの作り方。',
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: ({ canvasElement }) => {
    assert(canvasElement.textContent.includes('support@example.com'), '公開の環境変数が出ていない');
    find(canvasElement, 'button', HTMLButtonElement).click();
    assert(goto.mock.calls[0]?.[0] === '/blog/hello-bun', 'goto が呼ばれていない');
  },
};
