import { assert, find, type, waitFor, type Meta, type StoryObj } from '@soroe/soroe';
import { getRouter } from '@soroe/soroe/nextjs/navigation.mock';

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
    await type(find(canvasElement, 'input', HTMLInputElement), 'tote');
    find(canvasElement, 'button', HTMLButtonElement).click();
    await waitFor(() =>
      assert(
        getRouter().push.mock.calls.at(-1)?.[0] === '/products?q=tote',
        'router.push に検索語が渡っていない',
      ),
    );
  },
};
