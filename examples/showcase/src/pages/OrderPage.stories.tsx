import type { Meta, StoryObj } from '@soroe/soroe';
import { reactRouterParameters, withRouter } from '@soroe/soroe/addons/react-router';
import { expect } from '@soroe/soroe/test';

import { OrderPage, type OrderData } from './OrderPage';

const order: OrderData = { coffee: 'Midnight espresso', bags: 2, status: 'Arrives on Friday' };

const meta = {
  title: 'Pages/Order',
  component: OrderPage,
  decorators: [withRouter],
  parameters: {
    reactRouter: {
      ...reactRouterParameters({
        location: { pathParams: { orderId: '1042' } },
        routing: { path: '/orders/:orderId', loader: () => order },
      }),
      disable: false,
    },
    tryThis: {
      feature: 'Pages that need a router',
      steps: [
        'Click Delivery: the page navigates, inside the story.',
        'Open the React Router panel: the loader call and each navigation are listed.',
      ],
      docs: 'addons/bundled/react-router',
    },
  },
} satisfies Meta<typeof OrderPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Items: Story = {};
export const OpensDelivery: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('link', { name: 'Delivery' }));
    await expect(await canvas.findByText('Arrives on Friday')).toBeVisible();
  },
};
