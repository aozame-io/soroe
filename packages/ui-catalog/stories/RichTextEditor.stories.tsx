/** @jsxImportSource #jsx */
import { RichTextEditor, type RichTextEditorProps } from '@soroe/markdown/preact/rich';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, userEvent } from '@soroe/soroe/test';
import { FormField } from '@soroe/ui/preact';

import { inEnglish, translated } from './language';
import { NOTE, TABLE } from './markdownTexts';

/**
 * A field for writing a text as it will look: bold is bold, a list is a list. The app gets Markdown,
 * the same as from `MarkdownEditor`, so `Markdown` shows what was written.
 *
 * - Japanese, Chinese and every other input method work: keys during a composition are left alone
 * - `#`, `-`, `1.`, `>` or `[ ]` and a space at the start of a line make the block, as in Markdown
 * - The buttons show what the caret is in. Bold, italic, code and link have shortcuts
 * - The row of buttons is one stop for the Tab key, and the Tab key leaves the field
 * - It is on its own path, `@soroe/markdown/react/rich`: only a page that edits loads the engine
 */
const meta: Meta<RichTextEditorProps> = {
  title: 'Markdown/RichTextEditor',
  component: RichTextEditor,
  args: { 'aria-label': 'Note', defaultValue: NOTE, onChange: fn() },
  // The first text is no prop the catalog translates by itself: it is not always for people
  render: ({ defaultValue = '', ...args }) => (
    <RichTextEditor {...args} defaultValue={translated(defaultValue)} />
  ),
};
export default meta;

export const Default: StoryObj<RichTextEditorProps> = {
  play: inEnglish(async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Note' });
    await expect(canvas.getByRole('toolbar', { name: 'Formatting' })).toBeVisible();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await userEvent.click(field);
    const bold = canvas.getByRole('button', { name: 'Bold' });
    await userEvent.click(bold);
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(bold);
    await expect(bold).toHaveAttribute('aria-pressed', 'false');
  }),
};

/**
 * Markdown the editor does not write by itself, such as a table, stays in the text as it was
 * written, in a dashed frame. It can be changed there as text, and nothing of it is lost.
 */
export const KeptAsWritten: StoryObj<RichTextEditorProps> = {
  args: { defaultValue: TABLE },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getAllByRole('checkbox', { name: 'Done' })).toHaveLength(3);
    await expect(canvas.getByText(/\| Tea \| Water \| Minutes \|/u)).toBeVisible();
  }),
};

/** In a `FormField`, which gives the label, a hint and what is wrong. `name` sends the Markdown with the form. */
export const InAForm: StoryObj<RichTextEditorProps> = {
  args: {
    'aria-label': undefined,
    defaultValue: '',
    name: 'comment',
    rows: 4,
    placeholder: 'Write here',
  },
  render: (args) => (
    <FormField label="Comment" hint="Lists and links work here." error="Write a comment first.">
      {(control) => <RichTextEditor {...args} {...control} />}
    </FormField>
  ),
  play: inEnglish(async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Comment' });
    await expect(field).toBeInvalid();
    await expect(field).toHaveAccessibleDescription(/Lists and links work here/u);
  }),
};
