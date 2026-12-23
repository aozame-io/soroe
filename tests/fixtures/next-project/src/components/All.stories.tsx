import type { Meta, StoryObj } from '@soroe/soroe';
import { revalidatePath } from '@soroe/soroe/nextjs/cache.mock';
import { cookies, headers } from '@soroe/soroe/nextjs/headers.mock';
import { getRouter } from '@soroe/soroe/nextjs/navigation.mock';
import { expect, waitFor } from '@soroe/soroe/test';

import { GuidePage } from './GuidePage';
import { Hero } from './Hero';
import { Lazy } from './Lazy';
import { Nav } from './Nav';
import { SaveForm } from './SaveForm';
import { Title } from './Title';
import { UserBadge } from './UserBadge';

const meta = { title: 'Rich' } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Fonts: Story = {
  render: () => <Title text="Fonts" />,
  play: async ({ canvas }) => {
    const h1 = canvas.getByRole('heading');
    await expect(getComputedStyle(h1).fontFamily).toMatch(/Inter/u);
    await expect(getComputedStyle(h1).getPropertyValue('--font-inter')).toMatch(/Inter/u);
    await expect(getComputedStyle(canvas.getByText('local')).fontFamily).not.toBe(
      getComputedStyle(document.body).fontFamily,
    );
  },
};

export const Styles: Story = {
  render: () => <Hero />,
  play: async ({ canvas, canvasElement }) => {
    const section = canvasElement.querySelector('section') as HTMLElement;
    await expect(getComputedStyle(section).color).toBe('rgb(1, 2, 3)');
    await expect(getComputedStyle(section).paddingLeft).toBe('16px');
    const h2 = canvas.getByRole('heading');
    await expect(h2).toHaveTextContent('Rich at https://api.test');
    await expect(getComputedStyle(h2).textDecorationLine).toBe('underline');
    await expect(getComputedStyle(h2).marginTop).toBe('0px');
    await expect(canvas.getByRole('link')).toHaveAttribute('href', '/about/');
    for (const img of canvas.getAllByRole('img'))
      await expect(img.getAttribute('src')).toBeTruthy();
    const imported = canvas.getByAltText('imported') as HTMLImageElement;
    await waitFor(() => expect(imported.naturalWidth).toBeGreaterThan(0));
    await expect(imported.getAttribute('width')).toBeTruthy();
    const pub = canvas.getByAltText('public') as HTMLImageElement;
    await waitFor(() => expect(pub.naturalWidth).toBeGreaterThan(0));
  },
};

export const Server: Story = {
  render: () => <UserBadge />,
  beforeEach: async () => {
    (await cookies()).set('user', 'aki');
    (await headers()).set('x-agent', 'test');
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('badge')).toHaveTextContent('aki via test (0)');
  },
};

export const Client: Story = {
  render: () => <Nav name="Aki" />,
  parameters: { nextjs: { navigation: { pathname: '/posts/7', segments: [['id', '7']] } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('navigation')).toHaveTextContent(
      'Home | Hello, Aki! | /posts/7 | 7',
    );
  },
};

export const Japanese: Story = {
  render: () => <Nav name="Aki" />,
  globals: { locale: 'ja' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('navigation')).toHaveTextContent('ホーム | Akiさん、こんにちは');
  },
};

export const Action: Story = {
  render: () => <SaveForm />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(await canvas.findByText('saved first')).toBeVisible();
    await expect(revalidatePath).toHaveBeenCalledWith('/posts');
  },
};

export const ActionRedirects: Story = {
  render: () => <SaveForm />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.clear(canvas.getByLabelText('title'));
    await userEvent.type(canvas.getByLabelText('title'), 'go');
    await userEvent.click(canvas.getByRole('button'));
    await waitFor(() => expect(getRouter().push).toHaveBeenCalledWith('/posts'));
  },
};

export const Dynamic: Story = {
  render: () => <Lazy />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('chart is here')).toBeVisible();
  },
};

export const Mdx: Story = {
  render: () => <GuidePage />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Guide' })).toHaveAttribute('data-mdx', 'yes');
    await expect(canvas.getByText('chart is here')).toBeVisible();
  },
};
