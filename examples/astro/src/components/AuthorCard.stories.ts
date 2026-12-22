import type { Meta, StoryObj } from '@soroe/soroe';

import AuthorCard from './AuthorCard.astro';

/** `astro:assets` の `<Image>` を使う部品（カタログでは素の `<img>` になる）。 */
const meta = {
  title: 'Content/AuthorCard',
  component: AuthorCard,
  // カタログをサブパスに置いても画像が出るよう、public/ のファイルを相対パスで渡す
  args: { name: '青木 さくら', role: '編集', avatar: './avatar.svg' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
