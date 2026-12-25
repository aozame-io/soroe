/** @jsxImportSource #jsx */
import { MarkdownEditor, type MarkdownEditorProps } from '@soroe/markdown/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, userEvent } from '@soroe/soroe/test';
import { FormField } from '@soroe/ui/preact';

import { inEnglish, translated } from './language';
import { NOTE } from './markdownTexts';

/**
 * A field for writing Markdown, with a preview drawn by `Markdown`.
 *
 * - It is a plain text field: Japanese, Chinese and every other input method work as in any field,
 *   and so do undo, spell checking and dictation
 * - The buttons write the signs of Markdown around the selection or before its lines, and take them
 *   away when pressed again. Bold, italic, code and link have shortcuts
 * - Enter in a list starts the next item; Enter on an empty item ends the list
 * - The row of buttons is one stop for the Tab key: the arrows, Home and End go from button to button
 */
const meta: Meta<MarkdownEditorProps> = {
  title: 'Markdown/MarkdownEditor',
  component: MarkdownEditor,
  args: { 'aria-label': 'Note', defaultValue: NOTE, onChange: fn() },
  // The first text is no prop the catalog translates by itself: it is not always for people
  render: ({ defaultValue = '', ...args }) => (
    <MarkdownEditor {...args} defaultValue={translated(defaultValue)} />
  ),
};
export default meta;

export const Default: StoryObj<MarkdownEditorProps> = {
  play: inEnglish(async ({ canvas, args }) => {
    const field = canvas.getByRole('textbox', { name: 'Note' });
    await expect(canvas.getByRole('toolbar', { name: 'Formatting' })).toBeVisible();
    await userEvent.click(field);
    if (!(field instanceof HTMLTextAreaElement)) throw new Error('not a text field');
    field.setSelectionRange(0, 0);
    await userEvent.click(canvas.getByRole('button', { name: 'Heading' }));
    await expect(field).toHaveValue(`## ${NOTE}`);
    await expect(field).toHaveFocus();
    await expect(args.onChange).toHaveBeenLastCalledWith(`## ${NOTE}`);
    // In hono/jsx, `userEvent` puts the cursor at the end of a text that is drawn again. A browser leaves it
    field.setSelectionRange(3, 3);
    await userEvent.click(canvas.getByRole('button', { name: 'Heading' }));
    await expect(field).toHaveValue(NOTE);
  }),
};

/**
 * The preview shows the text as `Markdown` will show it later: give `viewer` the same props as
 * there. While it is open the field is hidden, and what was typed is kept.
 */
export const Preview: StoryObj<MarkdownEditorProps> = {
  args: { viewer: { headingLevel: 3, breaks: true } },
  play: inEnglish(async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Preview' });
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    const view = canvas.getByRole('region', { name: 'Preview' });
    await expect(view).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Bold' })).toBeDisabled();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
  }),
};

/** In a `FormField`, which gives the label, a hint and what is wrong. `name` sends the text with the form. */
export const InAForm: StoryObj<MarkdownEditorProps> = {
  args: { 'aria-label': undefined, defaultValue: '', name: 'comment', rows: 4 },
  render: (args) => (
    <FormField label="Comment" hint="Markdown works here." error="Write a comment first.">
      {(control) => <MarkdownEditor {...args} {...control} />}
    </FormField>
  ),
  play: inEnglish(async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Comment' });
    await expect(field).toBeInvalid();
    await expect(field).toHaveAccessibleDescription(/Markdown works here/u);
  }),
};
