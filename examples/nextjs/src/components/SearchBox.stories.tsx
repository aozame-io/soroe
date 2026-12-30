import type { Meta, StoryObj } from '@soroe/soroe';
import { getRouter } from '@soroe/soroe/nextjs/navigation.mock';
import { expect, userEvent, waitFor, within } from '@soroe/soroe/test';

import { SearchBox } from './SearchBox';

/** `useRouter` と `useSearchParams` を使い、見た目は Tailwind CSS で書いた検索欄。 */
const meta = {
  title: 'Products/SearchBox',
  component: SearchBox,
} satisfies Meta<typeof SearchBox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

/** `?q=` の値は `parameters.nextjs.navigation.query` から来る。 */
export const WithQuery: Story = {
  parameters: { nextjs: { navigation: { pathname: '/products', query: { q: 'マグカップ' } } } },
};

export const Submit: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox'), 'tote');
    await userEvent.click(canvas.getByRole('button'));
    await waitFor(() => expect(getRouter().push).toHaveBeenLastCalledWith('/products?q=tote'));
  },
};
