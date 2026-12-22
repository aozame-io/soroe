import { getRouter } from '@soroe/soroe/nuxt/app';
import { expect, userEvent, within } from '@soroe/soroe/test';

import ProductCard from './ProductCard.vue';

export default {
  component: ProductCard,
  parameters: {
    nuxt: {
      route: { path: '/products/7' },
      cookies: { token: 'abc' },
      fetch: {
        '/api/products/7': { name: 'Mug' },
        '/api/products/7?lang=en': { name: 'Mug (en)' },
      },
    },
  },
};

export const Default = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = (await canvas.findByRole('heading', { name: 'Mug (en)' })).closest('article');
    await expect(card).toHaveAttribute('data-marked');
    await expect(card).toHaveStyle({ color: 'rgb(1, 2, 3)' });
    // SFC の <style lang="scss"> にも nuxt.config の additionalData が効く
    await expect(canvas.getByRole('heading')).toHaveStyle({ borderLeftColor: 'rgb(1, 2, 3)' });
    for (const text of ['-10%', 'from the layer', 'Hello shop', 'https://api.example.com'])
      await expect(card).toHaveTextContent(text);
    // nuxt.config < NUXT_PUBLIC_*、レイヤー、app.config と appConfig の合成
    await expect(card).toHaveTextContent('"from": "env"');
    await expect(card).toHaveTextContent('"layer": "yes"');
    await expect(card).toHaveTextContent('"radius": 4');
    await expect(card).toHaveTextContent('"color": "green"');
    await expect(card).toHaveTextContent('abc r1 client products-id');

    await userEvent.click(canvas.getByRole('button', { name: 'Add (0)' }));
    await canvas.findByRole('button', { name: 'Add (1)' });

    const next = canvas.getByRole('link', { name: 'Next' });
    await expect(next).toHaveAttribute('href', '/products/8');
    await userEvent.click(next);
    await userEvent.click(canvas.getByRole('button', { name: 'Pay' }));
    await expect(getRouter().push).toHaveBeenCalledWith('https://example.com/pay');
    await expect(getRouter().push).toHaveBeenCalledTimes(2);
  },
};

/** The parameters go on top of the project's config; the store starts afresh in every story. */
export const Overridden = {
  parameters: {
    nuxt: {
      runtimeConfig: { public: { api: 'https://story.test' } },
      appConfig: { theme: { color: 'red' } },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('button', { name: 'Add (0)' });
    await expect(canvasElement).toHaveTextContent('https://story.test');
    await expect(canvasElement).toHaveTextContent('"color": "red"');
    await expect(canvasElement).toHaveTextContent('"radius": 4');
  },
};
