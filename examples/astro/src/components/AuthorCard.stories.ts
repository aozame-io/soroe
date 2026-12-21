import type { Meta, StoryObj } from '@soroe/soroe';

import AuthorCard from './AuthorCard.astro';

/** `astro:assets` の `<Image>` を使う部品（カタログでは素の `<img>` になる）。 */
const meta = {
  title: 'Content/AuthorCard',
  component: AuthorCard,
  args: { name: '青木 さくら', role: '編集' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
