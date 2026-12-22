/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Accordion, Disclosure } from '@soroe/ui/preact';

import { inEnglish } from './language';

type Args = { name?: string };

/**
 * 同じ種類の `Disclosure` を並べます。よくある質問など。
 *
 * - 題は見出しにする（`level`）。読み上げソフトで、題から題へ飛べる
 * - 1 つだけ開くようにするなら、全部に同じ `name` を渡す。くらべたいものには使わない。片方が閉じてしまう
 */
const meta: Meta<Args> = {
  title: '部品/Accordion',
  component: Accordion,
  render: ({ name }) => (
    <Accordion>
      {['Can I change it later?', 'How do I cancel?'].map((title) => (
        <Disclosure key={title} level={3} title={title} {...(name === undefined ? {} : { name })}>
          Yes, on the settings page.
        </Disclosure>
      ))}
    </Accordion>
  ),
};
export default meta;

export const Default: StoryObj<Args> = {};
export const OneOpen: StoryObj<Args> = {
  args: { name: 'questions' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const [first, second] = canvas.getAllByText('Yes, on the settings page.');
    await userEvent.click(
      canvas.getByRole('heading', { name: 'Can I change it later?', level: 3 }),
    );
    await expect(first).toBeVisible();
    await userEvent.click(canvas.getByRole('heading', { name: 'How do I cancel?' }));
    await expect(second).toBeVisible();
    await expect(first).not.toBeVisible();
  }),
};
