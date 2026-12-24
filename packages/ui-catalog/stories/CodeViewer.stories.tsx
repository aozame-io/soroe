/** @jsxImportSource #jsx */
import { codeFiles, CodeViewer, type CodeViewerProps } from '@soroe/code/preact';
import { Markdown } from '@soroe/markdown/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { FilePreview } from '@soroe/ui/preact';

import { useState, type ReactNode } from '#jsx';

import { inEnglish } from './language';
import { ANSWER, BUTTON, manyLines } from './sampleCode';

/**
 * Code to read, in the colors of its language.
 *
 * - It comes from `@soroe/code`, a package of its own beside `@soroe/ui`. A language is fetched when a
 *   text in it first appears; until then the text has one color
 * - The language comes from the end of `name`, or from `language`
 * - In a page it is as high as the code. Set a height with `className`, or `fill` a box that has one,
 *   and it scrolls inside
 * - Numbers of lines are not copied with the code
 */
const meta: Meta<CodeViewerProps> = {
  title: 'Code/CodeViewer',
  component: CodeViewer,
  args: { text: BUTTON, name: 'src/SaveButton.tsx' },
  argTypes: { text: { control: false }, gutter: { control: false }, actions: { control: false } },
};
export default meta;

type Story = StoryObj<CodeViewerProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.getByRole('group', { name: 'src/SaveButton.tsx' })).toBeVisible();
    // The language is there: the first word has a color of its own
    await waitFor(() => expect(canvasElement.querySelector('code span span span')).not.toBeNull());
    const wrap = canvas.getByRole('button', { name: 'Wrap lines' });
    await userEvent.click(wrap);
    await expect(wrap).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(wrap);
  }),
};

/** Lines to talk about. `line` also scrolls to one. */
export const MarkedLines: Story = { args: { marked: [8, [10, 15]] } };

/** A piece from the middle of a file. */
export const FromTheMiddle: Story = {
  args: { text: BUTTON.split('\n').slice(8, 15).join('\n'), startLine: 9 },
};

/** 50,000 lines. Only those that came near the window are drawn one by one. */
export const LongFile: Story = {
  render: (args) => (
    <div style={{ height: '420px' }}>
      <CodeViewer {...args} text={manyLines(50_000)} name="places.ts" line={30_000} fill />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('[data-line="30000"]')).toBeVisible());
    await expect(canvasElement.querySelectorAll('[data-line]').length).toBeLessThan(1000);
  },
};

const drawCode = (text: string, language: string | undefined): ReactNode => (
  <CodeViewer text={text} language={language} lineNumbers={false} />
);

/** In the answer of an assistant: `Markdown` hands its blocks of code over. */
export const InMarkdown: Story = { render: () => <Markdown text={ANSWER} code={drawCode} /> };

function Preview() {
  const [current, setCurrent] = useState<string | undefined>('button');
  return (
    <FilePreview
      items={[{ id: 'button', name: 'SaveButton.tsx' }]}
      current={current}
      onCurrent={setCurrent}
      viewers={[codeFiles]}
      source={() => new Blob([BUTTON])}
    />
  );
}

/** `codeFiles` opens files with code and plain text in a `FilePreview`. */
export const InAPreview: Story = { render: () => <Preview /> };
