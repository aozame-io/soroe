/** @jsxImportSource #jsx */
import { CopyIcon, ReloadIcon, SparklesIcon, ThumbsDownIcon, ThumbsUpIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Avatar,
  Chat,
  ChatAttachment,
  ChatInput,
  ChatMessage,
  ChatMessages,
  ChatSuggestions,
  IconButton,
  type ChatInputProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { History } from './chatHistory';
import { FIRST, useReply, type Message } from './chatReply';
import { inEnglish } from './language';

import s from './layout.module.css';

/**
 * A conversation, as with an assistant or with other people: the messages, and the field below.
 *
 * - `Chat` is the frame and needs a height. `ChatMessages` scrolls, and stays at the end while a
 *   reply comes in. Once the reader scrolls up nothing moves, and a button leads back
 * - A `ChatMessage` with `streaming` is still coming in. Screen readers get it once, when it is whole
 * - In `ChatInput`, Enter sends and Shift+Enter is a new line. The Enter that ends a conversion of
 *   Japanese or Chinese does not send. On a phone, Enter is a new line and the button sends
 * - Nothing is sent anywhere: `onSend` gives the text to the app. Markdown is drawn by the app too
 */
const meta: Meta<ChatInputProps> = {
  title: 'Components/Chat',
  component: ChatInput,
  subcomponents: { Chat, ChatMessages, ChatMessage, ChatSuggestions, ChatAttachment },
  args: { label: 'Message', placeholder: 'Ask anything', sendOn: 'enter', disabled: false },
  argTypes: {
    onSend: { control: false },
    onStop: { control: false },
    onFiles: { control: false },
    onChange: { control: false },
    attachments: { control: false },
    tools: { control: false },
    value: { control: false },
    busy: { control: false },
  },
};
export default meta;

function Talk(props: ChatInputProps & { first?: Message[] }) {
  const { first = FIRST, ...input } = props;
  const { messages, send, stop, isBusy } = useReply(first);
  return (
    <Chat className={s['chat']}>
      <ChatMessages label="Conversation with Soroe">
        {messages.map((m) => (
          <ChatMessage
            key={m.id}
            name={m.name}
            mine={m.mine}
            streaming={m.streaming}
            actions={
              m.mine || m.streaming ? undefined : (
                <>
                  <IconButton icon={<CopyIcon />} label="Copy" />
                  <IconButton icon={<ReloadIcon />} label="Try again" />
                  <IconButton icon={<ThumbsUpIcon />} label="Good answer" />
                  <IconButton icon={<ThumbsDownIcon />} label="Bad answer" />
                </>
              )
            }
          >
            {m.text}
          </ChatMessage>
        ))}
      </ChatMessages>
      <ChatInput {...input} busy={isBusy} onSend={send} onStop={stop} />
    </Chat>
  );
}

export const Default: StoryObj<ChatInputProps> = {
  render: (args) => <Talk {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Message' });
    await expect(canvas.getByRole('button', { name: 'Send' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    // The Enter that ends a conversion sends nothing
    await userEvent.type(field, 'How do I show a date');
    field.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
    );
    await expect(field).toHaveValue('How do I show a date');
    await userEvent.type(field, '?{Enter}');
    await expect(field).toHaveValue('');
    await expect(canvas.getByText('How do I show a date?')).toBeVisible();
    // While the reply comes in, the same button stops it
    await userEvent.click(await canvas.findByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Stop' })).toBeNull());
    await userEvent.type(field, 'And a time?{Enter}');
    await waitFor(
      () =>
        expect(canvas.getByRole('status')).toHaveTextContent(
          'Soroe, Here is a short answer that comes in piece by piece, as from a model.',
        ),
      { timeout: 4000 },
    );
  }),
};

/** At the start there are no messages: say what can be asked, as buttons. */
export const Suggestions: StoryObj<ChatInputProps> = {
  render: function Start(args) {
    const [text, setText] = useState('');
    return (
      <Chat className={s['chat']}>
        <ChatMessages label="Conversation with Soroe">
          <ChatSuggestions
            label="Suggestions"
            items={['Summarize this page', 'Write a reply', 'Explain this error']}
            onChoose={setText}
          />
        </ChatMessages>
        <ChatInput {...args} value={text} onChange={setText} onSend={() => undefined} />
      </Chat>
    );
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Write a reply' }));
    await waitFor(() =>
      expect(canvas.getByRole('textbox', { name: 'Message' })).toHaveValue('Write a reply'),
    );
    await expect(canvas.getByRole('button', { name: 'Send' })).not.toHaveAttribute('aria-disabled');
  }),
};

/** With `onFiles` the button for files shows, and files can be pasted and dropped. The app keeps them, and shows them in `attachments`. */
export const Files: StoryObj<ChatInputProps> = {
  render: function WithFiles(args) {
    const [files, setFiles] = useState(['Screenshot.png']);
    return (
      <Chat className={s['chat']}>
        <ChatMessages label="Conversation with Soroe">
          <ChatMessage
            name="You"
            mine
            attachments={<ChatAttachment name="Report.pdf" detail="240 KB" href="#report" />}
          >
            Can you check the numbers on page 2?
          </ChatMessage>
        </ChatMessages>
        <ChatInput
          {...args}
          onSend={() => setFiles([])}
          onFiles={(added) => setFiles((had) => [...had, ...added.map((file) => file.name)])}
          attachments={
            files.length === 0
              ? undefined
              : files.map((name) => (
                  <ChatAttachment
                    key={name}
                    name={name}
                    detail="1.2 MB"
                    onRemove={() => setFiles((had) => had.filter((file) => file !== name))}
                  />
                ))
          }
        />
      </Chat>
    );
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Attach files' })).toBeVisible();
    // A file alone can be sent
    await expect(canvas.getByRole('button', { name: 'Send' })).not.toHaveAttribute('aria-disabled');
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Screenshot.png' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Send' })).toHaveAttribute('aria-disabled', 'true'),
    );
  }),
};

/** Among several people: `named` shows who wrote, with an `Avatar` and the time. */
export const People: StoryObj<ChatInputProps> = {
  render: (args) => (
    <Chat className={s['chat']}>
      <ChatMessages label="Design team">
        <ChatMessage
          name="Ada Lovelace"
          named
          time="10:42"
          avatar={<Avatar name="Ada Lovelace" size="s" isNamed />}
        >
          The new icons are in. Can someone look at them today?
        </ChatMessage>
        <ChatMessage
          name="Grace Hopper"
          named
          time="10:45"
          avatar={<Avatar name="Grace Hopper" size="s" isNamed />}
        >
          I will, after lunch.
        </ChatMessage>
        <ChatMessage name="You" mine time="10:46">
          Thank you!
        </ChatMessage>
      </ChatMessages>
      <ChatInput {...args} placeholder="Write to the team" onSend={() => undefined} />
    </Chat>
  ),
};

/**
 * A long answer without a bubble (`plain`), a message that did not get there (`error`, with `onRetry`
 * for a button to try again), one that is on its way (`busy`) and a reply that is coming in.
 */
export const States: StoryObj<ChatInputProps> = {
  render: (args) => (
    <Chat className={s['chat']}>
      <ChatMessages label="Conversation with Soroe">
        <ChatMessage name="You" mine>
          How do I add a dark theme?
        </ChatMessage>
        <ChatMessage name="Soroe" plain avatar={<SparklesIcon label="" />}>
          Put the provider around the app and give it the theme. Every component follows it, and
          nothing is drawn again when it changes.
        </ChatMessage>
        <ChatMessage
          name="You"
          mine
          error="Not sent. Check the connection."
          onRetry={() => undefined}
        >
          And how do I change the accent color?
        </ChatMessage>
        <ChatMessage name="You" mine busy>
          Never mind, I found it.
        </ChatMessage>
        <ChatMessage name="Soroe" plain streaming avatar={<SparklesIcon label="" />} />
      </ChatMessages>
      <ChatInput {...args} busy onStop={() => undefined} onSend={() => undefined} />
    </Chat>
  ),
};

/**
 * Older messages come in above the others: `loading` and `error` of `ChatMessages` show there. A
 * `ChatAttachment` shows how much of it has arrived (`busy`, `progress`), or why it did not (`error`).
 */
export const Loading: StoryObj<ChatInputProps> = {
  render: (args) => <History {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(canvas.getByText('Has anyone looked at the new colors?')).toBeVisible(),
    );
  }),
};
