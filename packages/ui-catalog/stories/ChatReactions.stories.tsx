/** @jsxImportSource #jsx */
import { CornerDownLeftIcon, PinIcon, UserPlusIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Avatar,
  Chat,
  ChatDivider,
  ChatEvent,
  ChatInput,
  ChatMentions,
  ChatMessage,
  ChatMessages,
  ChatQuote,
  ChatReactions,
  ChatReceipt,
  ChatReplies,
  ChatText,
  ChatTyping,
  IconButton,
  ReactionButton,
  Stack,
  type ChatReactionsProps,
  type Reaction,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';
import { toggled } from './messenger/talks';
import { HILLS } from './pictures';

import s from './layout.module.css';

/**
 * What people need to talk with each other, around the parts of `Chat`: reactions, replies, who has
 * read it, who is writing, mentions. `Examples/Messaging app` puts them together.
 *
 * - `ChatReactions` and `ChatReceipt` go in the `actions` of a `ChatMessage`, a `ReactionButton` in its
 *   `tools`, a `ChatQuote` at the top of its text
 * - `ChatText` draws plain text with links and mentions. `ChatMentions` around a `ChatInput` opens the
 *   list of people at `@`
 * - `ChatDivider` and `ChatEvent` go between the messages, `ChatTyping` below them
 */
const meta: Meta<ChatReactionsProps> = {
  title: 'Components/ChatReactions',
  component: ChatReactions,
  subcomponents: {
    ReactionButton,
    ChatQuote,
    ChatReplies,
    ChatReceipt,
    ChatTyping,
    ChatDivider,
    ChatEvent,
    ChatText,
    ChatMentions,
  },
  argTypes: { onToggle: { control: false }, children: { control: false } },
};
export default meta;

const QUICK = [
  { emoji: '👍', label: 'Thumbs up' },
  { emoji: '❤️', label: 'Heart' },
  { emoji: '😂', label: 'Laughing' },
  { emoji: '🎉', label: 'Party' },
];
const FIRST: readonly Reaction[] = [
  { emoji: '👍', label: 'Thumbs up', count: 3, mine: true, names: ['Ada', 'Grace', 'Aoi'] },
  { emoji: '🎉', label: 'Party', count: 1, names: ['Ada'] },
];

/** A press puts a reaction there or takes it back. The button at the end adds another one. */
export const Default: StoryObj<ChatReactionsProps> = {
  args: { items: FIRST },
  render: function React({ items }) {
    const [all, setAll] = useState(items);
    const toggle = (emoji: string): void => setAll((had) => toggled(had, emoji));
    return (
      <ChatReactions items={all} onToggle={toggle}>
        <ReactionButton emojis={QUICK} onChoose={toggle} />
      </ChatReactions>
    );
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Party, 1 person/u }));
    await expect(await canvas.findByRole('button', { name: /^Party, 2 people/u })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Add a reaction' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Heart' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /^❤️, 1 person/u })).toBeVisible(),
    );
  }),
};

/**
 * Messages of the same person go on without the name (`joined`). A line says where the unread ones begin,
 * and small words in the middle what happened. A mention of the reader stands out.
 */
export const Talk: StoryObj<ChatReactionsProps> = {
  render: () => (
    <Chat className={s['chat']}>
      <ChatMessages label="Design team">
        <ChatDivider>Today</ChatDivider>
        <ChatEvent icon={<UserPlusIcon />} time="10:40">
          Grace joined
        </ChatEvent>
        <ChatMessage
          name="Ada Lovelace"
          named
          time="10:42"
          avatar={<Avatar name="Ada Lovelace" size="s" isNamed />}
          tools={
            <>
              <ReactionButton emojis={QUICK} onChoose={() => undefined} />
              <IconButton icon={<CornerDownLeftIcon />} label="Reply" />
            </>
          }
        >
          <ChatText>The plan is at https://example.com/plan.</ChatText>
        </ChatMessage>
        <ChatMessage
          name="Ada Lovelace"
          named
          joined
          avatar={<Avatar name="Ada Lovelace" size="s" isNamed />}
          actions={
            <ChatReplies
              count={3}
              people={[{ name: 'Grace Hopper' }, { name: 'Aoi Tanaka' }]}
              time="10:58"
              onOpen={() => undefined}
            />
          }
        >
          <ChatText me={['Aoi Tanaka']}>@Aoi Tanaka can you look at it today?</ChatText>
        </ChatMessage>
        <ChatDivider unread>New messages</ChatDivider>
        <ChatMessage name="Aoi Tanaka" mine time="10:46" actions={<ChatReceipt state="read" />}>
          <ChatQuote name="Ada Lovelace" src={HILLS}>
            The plan is at https://example.com/plan.
          </ChatQuote>
          <ChatText mentions={['Ada Lovelace']}>I will, @Ada Lovelace.</ChatText>
        </ChatMessage>
      </ChatMessages>
      <ChatTyping names={['Ada', 'Grace']} />
    </Chat>
  ),
};

/** A quote in a message, one above the field with a button to cancel the reply, and one that is pinned. */
export const Quotes: StoryObj<ChatReactionsProps> = {
  render: () => (
    <Stack>
      <ChatQuote name="Ada Lovelace" onOpen={() => undefined}>
        We meet at the station at 8:30.
      </ChatQuote>
      <ChatQuote name="Ada Lovelace" onRemove={() => undefined}>
        We meet at the station at 8:30.
      </ChatQuote>
      <ChatQuote name="Ada Lovelace" label="Pinned" icon={<PinIcon />} onOpen={() => undefined}>
        We meet at the station at 8:30.
      </ChatQuote>
    </Stack>
  ),
};

/** On the server, with the others, read; in a group how many or who. */
export const Receipts: StoryObj<ChatReactionsProps> = {
  render: () => (
    <Stack>
      <ChatReceipt state="sent" />
      <ChatReceipt state="delivered" />
      <ChatReceipt state="read" />
      <ChatReceipt state="read" count={3} />
      <ChatReceipt state="read" people={[{ name: 'Ada Lovelace' }, { name: 'Grace Hopper' }]} />
    </Stack>
  ),
};

/** One, two, and more than there is room for. The line keeps its height while nobody writes. */
export const Writing: StoryObj<ChatReactionsProps> = {
  render: () => (
    <Stack>
      <ChatTyping names={['Ada']} />
      <ChatTyping names={['Ada', 'Grace']} />
      <ChatTyping names={['Ada', 'Grace', 'Ben', 'Dana']} />
      <ChatTyping names={[]} />
    </Stack>
  ),
};

/** `@` opens the list. The arrows go through it, Enter or Tab takes one, Escape closes it. */
export const Mentions: StoryObj<ChatReactionsProps> = {
  render: () => (
    <Chat className={s['chat']}>
      <ChatMessages label="Design team" />
      <ChatMentions
        label="People to mention"
        people={[
          { name: 'Ada Lovelace', detail: 'Development' },
          { name: 'Grace Hopper', detail: 'Design' },
          { name: 'everyone', detail: 'All who are in this conversation' },
        ]}
      >
        <ChatInput label="Message" placeholder="Write a message" onSend={() => undefined} />
      </ChatMentions>
    </Chat>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Message' });
    await userEvent.type(field, 'Hi @');
    await expect(await canvas.findAllByRole('option')).toHaveLength(3);
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(field).toHaveAttribute(
        'aria-activedescendant',
        canvas.getByRole('option', { name: /Grace/u }).id,
      ),
    );
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(field).toHaveValue('Hi @Grace Hopper '));
    await userEvent.type(field, '@');
    await expect(await canvas.findAllByRole('option')).toHaveLength(3);
  }),
};
