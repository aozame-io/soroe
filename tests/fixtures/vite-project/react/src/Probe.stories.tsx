import './index.css';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { Probe, Workers } from '@/Probe';

const meta = { component: Probe } satisfies Meta<typeof Probe>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    const rows = {
      virtual: 'my-plugin',
      alias: 'a',
      raw: '# hello raw',
      asset: 'true',
      env: 'https://api.example.com',
      define: '1.2.3 from-loadenv',
      transform: 'by plugin',
      eager: '{"./pages/a.ts":{"name":"a"},"./pages/b.ts":{"name":"b"}}',
      lazy: './pages/a.ts',
      camelCase: 'true',
      inline: 'true',
    };
    for (const [name, text] of Object.entries(rows))
      await expect(canvas.getByTestId(name)).toHaveTextContent(text);
    await expect(canvas.getByTestId('svgr').querySelector('circle')).not.toBeNull();
    await expect(canvas.getByTestId('icon').tagName.toLowerCase()).toBe('svg');
  },
};

export const Styles: Story = {
  tags: ['browser-only'],
  play: async ({ canvas }) => {
    const title = getComputedStyle(canvas.getByText('Probe'));
    // Tailwind's Vite plugin and a CSS Module
    await expect(title.color).toBe('rgb(18, 52, 86)');
    await expect(title.padding).toBe('16px');
    await expect(title.fontWeight).toBe('700');
    await expect(getComputedStyle(canvas.getByText('box')).color).toBe('rgb(1, 2, 3)');
  },
};

/** The catalog is built for production, and Vitest runs in its own mode. */
export const Mode: Story = {
  tags: ['browser-only'],
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('envOfMode')).toHaveTextContent('prod');
  },
};

export const InWorkers: Story = {
  tags: ['browser-only'],
  render: () => <Workers />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('2,4')).toBeInTheDocument();
  },
};
