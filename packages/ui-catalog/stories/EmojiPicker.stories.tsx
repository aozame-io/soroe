/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import {
  Chat,
  ChatInput,
  ChatMessage,
  ChatMessages,
  EmojiButton,
  EmojiPicker,
  insertAtCaret,
  ja,
  Stack,
  ToggleButton,
  UiProvider,
  type EmojiPickerProps,
} from '@soroe/ui/preact';

import { useRef, useState } from '#jsx';

import { inEnglish } from './language';

import s from './layout.module.css';

/**
 * All emoji to choose from, with a search by name.
 *
 * - The device draws the emoji: no pictures and no font are shipped. An emoji that the device has no
 *   picture for is left out, so that no empty box shows
 * - The names and the search words come in English, Japanese and Chinese, by the language of the app.
 *   They load when a picker first shows; an app without a picker never loads them
 * - From the search field, the down arrow goes to the emoji and Enter takes the first one found. In
 *   the emoji the arrow keys move, and Home and End go to the ends of a row
 * - The ones used lately and the skin tone are the app's to keep: `onRecentChange`, `onToneChange`
 * - `EmojiButton` opens the picker beside a button. `insertAtCaret` types the emoji into a field
 */
const meta: Meta<EmojiPickerProps> = {
  title: 'Components/EmojiPicker',
  component: EmojiPicker,
  subcomponents: { EmojiButton },
  args: { onSelect: fn(), onRecentChange: fn(), onToneChange: fn() },
  argTypes: {
    tone: { control: false },
    recent: { control: false },
    defaultTone: { options: [0, 1, 2, 3, 4, 5], control: 'inline-radio' },
  },
};
export default meta;

type Story = StoryObj<EmojiPickerProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const first = await canvas.findByRole('button', { name: 'grinning face' });
    await expect(canvas.getByRole('group', { name: 'Smileys and emotion' })).toContainElement(
      first,
    );
    const search = canvas.getByRole('searchbox', { name: 'Search emoji' });
    await userEvent.type(search, 'cat face');
    const found = await canvas.findByRole('group', { name: 'Search results' });
    await expect(found.querySelector('button')).toHaveAccessibleName('cat face');
    await userEvent.keyboard('{Enter}');
    await expect(args.onSelect).toHaveBeenCalledWith('🐱', {
      emoji: '🐱',
      plain: '🐱',
      name: 'cat face',
    });
    await expect(args.onRecentChange).toHaveBeenCalledWith(['🐱']);
  }),
};

/** The ones used lately come first. A skin tone is set for all emoji that take one. */
export const RecentAndTone: Story = {
  args: { defaultRecent: ['🎉', '👍', '🙏', '😂', '🍣'], defaultTone: 3 },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const recent = await canvas.findByRole('group', { name: 'Recently used' });
    await expect(recent.querySelectorAll('button')).toHaveLength(5);
    await expect(recent.querySelector('[aria-label="thumbs up"]')).toHaveTextContent('👍🏽');
    await userEvent.click(canvas.getByRole('button', { name: 'Skin tone: Medium' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Dark' }));
    await expect(args.onToneChange).toHaveBeenCalledWith(5);
    await expect(recent.querySelector('[aria-label="thumbs up"]')).toHaveTextContent('👍🏿');
    await expect(canvas.getByRole('button', { name: 'Skin tone: Dark' })).toHaveFocus();
  }),
};

/**
 * In Japanese, by the language of the provider: the names, the groups and the search. Hiragana finds
 * katakana, and English words still find emoji.
 */
export const Japanese: Story = {
  render: (args) => (
    <UiProvider locale="ja" words={{ ja }}>
      <EmojiPicker {...args} />
    </UiProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole('button', { name: 'にっこり笑う' });
    await userEvent.type(canvas.getByRole('searchbox'), 'すまいる');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'にっこり笑う' })).toBeVisible());
    await expect(canvas.queryByRole('button', { name: 'イヌの顔' })).toBeNull();
  },
};

function Field() {
  const [text, setText] = useState('See you at the party');
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className={s['chat']}>
      <Chat>
        <ChatMessages label="Conversation">
          <ChatMessage name="Mio">Are you coming on Friday?</ChatMessage>
        </ChatMessages>
        <ChatInput
          label="Message"
          value={text}
          onChange={setText}
          onSend={() => setText('')}
          tools={
            <EmojiButton
              onSelect={(emoji) => {
                const field = ref.current?.querySelector('textarea');
                if (field !== null && field !== undefined) insertAtCaret(field, emoji);
              }}
            />
          }
        />
      </Chat>
    </div>
  );
}

/**
 * In the bar of a chat field: `EmojiButton` in `tools`, and `insertAtCaret` types the emoji where the
 * caret was. The picker closes and the focus is in the field again.
 */
export const InAChatField: Story = {
  render: () => <Field />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Emoji' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'party popper' }));
    const field = canvas.getByRole('textbox', { name: 'Message' });
    await waitFor(() => expect(field).toHaveValue('See you at the party🎉'));
    await expect(field).toHaveFocus();
  }),
};

function Reactions() {
  const [counts, setCounts] = useState<Record<string, number>>({ '👍': 2, '🎉': 1 });
  const [mine, setMine] = useState<string[]>(['🎉']);
  const react = (emoji: string): void => {
    const isMine = mine.includes(emoji);
    setMine(isMine ? mine.filter((own) => own !== emoji) : [...mine, emoji]);
    setCounts((before) => ({ ...before, [emoji]: (before[emoji] ?? 0) + (isMine ? -1 : 1) }));
  };
  return (
    <ChatMessage
      name="Mio"
      named
      actions={
        <Stack row gap="s">
          {Object.entries(counts)
            .filter(([, count]) => count > 0)
            .map(([emoji, count]) => (
              <ToggleButton
                key={emoji}
                size="s"
                pressed={mine.includes(emoji)}
                onChange={() => react(emoji)}
              >
                {`${emoji} ${String(count)}`}
              </ToggleButton>
            ))}
          <EmojiButton label="Add a reaction" size="s" onSelect={(_, { plain }) => react(plain)} />
        </Stack>
      }
    >
      The new design is live.
    </ChatMessage>
  );
}

/** Reactions under a message: the buttons with the counts are the app's, `EmojiButton` adds one. */
export const AsAReaction: Story = {
  render: () => <Reactions />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Add a reaction' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'red heart' }));
    await expect(await canvas.findByRole('button', { name: '❤️ 1' })).toBeVisible();
  }),
};
