import type { Meta, StoryObj } from '@soroe/soroe';

import { Card } from './Card';

const meta = {
  title: 'Parts/Card',
  component: Card,
  args: { label: 'Press' },
  tags: ['autodocs', 'version:1.2.0'],
} satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};
export const Beta: Story = { tags: ['beta', 'deprecated'] };
export const FixedTheme: Story = { parameters: { themes: { themeOverride: 'forest' } } };
export const Hovered: Story = {
  parameters: { pseudo: { hover: ['.card'], focusVisible: true } },
};
export const Japanese: Story = { globals: { locale: 'ja' } };
export const RightToLeft: Story = { globals: { addonRtl: 'rtl' } };
export const WithDesign: Story = {
  parameters: {
    design: [
      { name: 'Drawing', type: 'image', url: '/drawing.svg' },
      { name: 'Page', type: 'iframe', url: '/page.html' },
      { name: 'Ticket', type: 'link', url: 'https://example.com/ticket' },
    ],
  },
};
