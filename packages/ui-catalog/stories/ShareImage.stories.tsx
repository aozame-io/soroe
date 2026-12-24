/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  CodeBlock,
  ShareImage,
  shareMarkdown,
  ShareTags,
  shareTagsHtml,
  type ShareImageProps,
  type ShareInfo,
} from '@soroe/ui/preact';

import { inEnglish, translated } from './language';
import { HILLS } from './pictures';

const LOGO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44"><rect width="44" height="44" rx="10" fill="#5b5bd6"/>' +
    '<path d="M12 16h17v8a8 8 0 0 1-17 0zM29 18h3a3 3 0 0 1 0 7h-3" fill="none" stroke="#fff" stroke-width="3"/></svg>',
)}`;

/**
 * The picture that other sites show with a link to your page, 1200 by 630 pixels. It is shown smaller here.
 *
 * - Make a PNG of it on the server with `next/og` or satori, or when you build, with a browser. The guide
 *   has an example of each
 * - The words choose their own size. What is too long is cut
 * - It takes `theme` and `accent` instead of the theme of the page, because it goes to other sites
 * - `ShareTags` puts its address, the title and the description into the `<head>` of the page
 */
const meta: Meta<ShareImageProps> = {
  title: 'Components/ShareImage',
  component: ShareImage,
  subcomponents: { ShareTags },
  args: {
    title: 'Coffee beans, roasted this morning',
    description: 'Two kinds from small farms, sent on the day they are roasted.',
    siteName: 'Example Shop',
    logo: <img src={LOGO} alt="" width={44} height={44} />,
  },
  argTypes: {
    theme: { options: ['light', 'dark'], control: 'inline-radio' },
    fit: { options: ['cover', 'contain'], control: 'inline-radio' },
    logo: { control: false },
    accent: { control: 'color' },
  },
  // The picture has one size. The SVG shows all of it in the room there is
  render: ({ title, description = '', ...args }) => (
    <svg viewBox="0 0 1200 630" style={{ display: 'block', width: '100%', maxWidth: '720px' }}>
      {/* A picture keeps its colors in high contrast */}
      <foreignObject width="1200" height="630" style={{ forcedColorAdjust: 'none' }}>
        {/* The size of the words comes from the text that is shown */}
        <ShareImage {...args} title={translated(title)} description={translated(description)} />
      </foreignObject>
    </svg>
  ),
};
export default meta;

export const Default: StoryObj<ShareImageProps> = {};

/** A photo, or a view of the page itself. */
export const WithPicture: StoryObj<ShareImageProps> = { args: { picture: HILLS } };

/** `theme` and your own `accent`. */
export const Dark: StoryObj<ShareImageProps> = {
  args: { theme: 'dark', accent: '#3fb984', picture: HILLS },
};

/** Long words are written smaller, and cut at last. The name of the site keeps its place. */
export const LongTitle: StoryObj<ShareImageProps> = {
  args: {
    title:
      'How we roast coffee beans in small amounts every morning, and why the ones you order today were still green yesterday',
    picture: HILLS,
  },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByText(/^How we roast coffee beans.*…$/u)).toBeVisible();
  }),
};

const PAGE: ShareInfo = {
  title: 'Coffee beans, roasted this morning',
  description: 'Two kinds from small farms.',
  url: 'https://www.example.com/beans',
  image: { src: '/beans.png', alt: 'A bag of coffee beans', width: 1200, height: 630 },
  siteName: 'Example Shop',
  locale: 'en-US',
};

/**
 * What `ShareTags` puts into the `<head>`, and the card as Markdown for GitHub, where a link stays a line
 * of text.
 */
export const Tags: StoryObj<ShareImageProps> = {
  render: () => (
    <>
      <ShareTags {...PAGE} />
      <CodeBlock label="HTML">{shareTagsHtml(PAGE)}</CodeBlock>
      <CodeBlock label="Markdown">{shareMarkdown(PAGE)}</CodeBlock>
    </>
  ),
};
