/** @jsxImportSource #jsx */
import { Markdown, type MarkdownProps } from '@soroe/markdown/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { inEnglish } from './language';
import { COMMENT, GUIDE, TABLE } from './markdownTexts';

/**
 * A text written in Markdown, in the look of Soroe UI: CommonMark, with the tables, task lists,
 * strikethrough and bare links of GitHub.
 *
 * - It is safe for a text from anybody. HTML in the text is shown as it was written and never run,
 *   and a link or a picture goes only to the web, a mail address, a phone number or the site itself
 * - It is complete in the HTML a server writes. In React it is a server component
 * - It comes from `@soroe/markdown`, a package of its own beside `@soroe/ui`
 */
const meta: Meta<MarkdownProps> = {
  title: 'Markdown/Markdown',
  component: Markdown,
  args: { text: GUIDE },
};
export default meta;

export const Default: StoryObj<MarkdownProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Brewing tea' })).toBeVisible();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(6);
    await expect(canvas.getByRole('link', { name: 'guide to tea' })).toHaveAttribute(
      'href',
      'https://example.com/tea',
    );
  }),
};

/**
 * A table says how each column is aligned, and scrolls in its place when it is wider. The box of a
 * task shows what is done; it cannot be pressed.
 */
export const TableAndTasks: StoryObj<MarkdownProps> = {
  args: { text: TABLE, headingLevel: 2 },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Tea, Water, Minutes' })).toBeVisible();
    await expect(canvas.getByRole('checkbox', { name: 'Order green tea' })).toBeChecked();
    await expect(canvas.getByRole('checkbox', { name: /Try the/u })).toBeDisabled();
  }),
};

/**
 * A comment from a visitor. With `headingLevel`, its `#` is a heading below those of the page; with
 * `breaks`, each line end is kept; with `images={false}`, a picture is only a link; with `newTab`,
 * links leave the page open. The script, the picture that would run one and the link to
 * `javascript:` are only text.
 */
export const FromAnybody: StoryObj<MarkdownProps> = {
  args: { text: COMMENT, headingLevel: 3, breaks: true, images: false, newTab: true },
  play: inEnglish(async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('heading', { level: 3, name: 'Thanks!' })).toBeVisible();
    await expect(canvas.getByText(/<script>alert\('hello'\)<\/script>/u)).toBeVisible();
    await expect(canvasElement.querySelector('script, img, [onerror]')).toBeNull();
    const links = canvas.getAllByRole('link');
    await expect(links).toHaveLength(1);
    await expect(links[0]).toHaveAttribute('href', 'https://example.com/cup.jpg');
    await expect(links[0]).toHaveAttribute('target', '_blank');
  }),
};
