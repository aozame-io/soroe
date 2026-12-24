/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { CodeRunner, Stack, TextArea, type CodeRunnerProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Runs JavaScript that is text, such as what a user wrote or what an AI answered, away from the app, and
 * shows its page, its console, what it gave, and its errors.
 *
 * - The code has no way to the app: not to its page, its cookies or its storage
 * - Unless you say so (`allow`), it sends no requests, shows no dialogs, opens no tabs and saves no files
 * - By itself it runs in a worker, where an endless loop can always be ended
 * - With `html` it runs in a page of its own, which is shown
 * - It waits for the button, or runs by itself with `auto`
 */
const meta: Meta<CodeRunnerProps> = {
  title: 'Components/CodeRunner',
  component: CodeRunner,
  args: { title: 'An example' },
  argTypes: { onEnd: { control: false } },
};
export default meta;

const PRICES = `const prices = [120, 80, 200];
const total = prices.reduce((sum, price) => sum + price, 0);
console.log('Prices', prices);
if (total > 300) console.warn('More than 300');
return { total, average: total / prices.length };`;

/** The console, and what the code gives back with `return`. */
export const Default: StoryObj<CodeRunnerProps> = {
  args: { code: PRICES },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Run' }));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Done in'));
    await expect(canvas.getByRole('log')).toHaveTextContent('total: 400');
    await expect(canvas.getByRole('log')).toHaveTextContent('More than 300');
  }),
};

const COUNTER_PAGE = `<style>
  body { margin: 0; padding: 16px; font: var(--soroe-text-m) var(--soroe-font); color: var(--soroe-text); background: var(--soroe-surface); }
</style>
<button>+1</button> <output>0</output>`;
const COUNTER = `const output = document.querySelector('output');
document.querySelector('button').addEventListener('click', () => {
  output.value = Number(output.value) + 1;
  console.log('Pressed', output.value);
});`;

/**
 * With `html` the code runs in a page of its own, and goes on there after its end. `theme` gives that
 * page the colors and sizes of where it is, as `--soroe-*` properties.
 */
export const WithPage: StoryObj<CodeRunnerProps> = {
  args: { code: COUNTER, html: COUNTER_PAGE, theme: true, height: 72, auto: true },
};

function Editor(args: CodeRunnerProps) {
  const [code, setCode] = useState(args.code);
  return (
    <Stack>
      <TextArea
        aria-label={args.title}
        value={code}
        rows={6}
        code
        onInput={(e) => setCode(e.currentTarget.value)}
      />
      <CodeRunner {...args} code={code} />
    </Stack>
  );
}

/** With `auto` the code runs as soon as it is there, and again a moment after it has changed. */
export const Playground: StoryObj<CodeRunnerProps> = {
  args: { code: `[1, 2, 3].map((n) => n * n)`, auto: true },
  render: (args) => <Editor {...args} />,
};

/** The code is ended after `timeout`. In a worker that also holds for a loop without an end. */
export const EndlessLoop: StoryObj<CodeRunnerProps> = {
  args: { code: 'let n = 0;\nfor (;;) n += 1;', timeout: 300, auto: true },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('took too long'));
  }),
};

/** An error says in which line of the code it was thrown. */
export const Throws: StoryObj<CodeRunnerProps> = {
  args: { code: 'const user = null;\n\nconsole.log(user.name);', auto: true },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('log')).toHaveTextContent('line 3'));
  }),
};
