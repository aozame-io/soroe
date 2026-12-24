/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  ChatBranch,
  ChatEdit,
  ChatFeedback,
  ChatMessage,
  ChatReasoning,
  ChatSources,
  ChatTool,
  type ChatToolProps,
  type ChatToolState,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { AssistantScreen } from './assistantScreen';
import { SOURCES, TRAP } from './assistantScript';
import { inEnglish } from './language';

import s from './layout.module.css';

/**
 * What a chat with an assistant shows besides the messages. They go into a `ChatMessage`.
 *
 * - `ChatReasoning` folds away what the assistant thought. It is open while it comes in
 * - `ChatTool` is a search, a calculation or a call to another service: how far it is, what went in
 *   and came out, and, where the app wants it, a question before it runs
 * - `ChatSources` lists the pages of an answer. An address that is not of the web is not a link
 * - `ChatBranch`, `ChatFeedback` and `CopyButton` go into the `actions` of a message, and
 *   `ChatEdit` takes the place of a message of the person
 * - None of them talks to a model: the app gives them what its model sent, whichever service it is
 */
const meta: Meta<ChatToolProps> = {
  title: 'Components/ChatAssistant',
  component: ChatTool,
  subcomponents: { ChatReasoning, ChatSources, ChatBranch, ChatFeedback, ChatEdit },
  args: { name: 'Search the web', detail: 'tea tasting order', state: 'done' },
  argTypes: {
    onAllow: { control: false },
    onDeny: { control: false },
    icon: { control: false },
    children: { control: false },
  },
};
export default meta;
type Story = StoryObj<ChatToolProps>;

/**
 * All of it together, with the parts that were there before: the list of chats is a `NavList`, the
 * model is chosen in a `Select`, and the answer is drawn by `Markdown` of `@soroe/markdown`. The
 * reply thinks, searches, and asks before it writes into the calendar. Nothing here calls a model.
 */
export const Default: Story = {
  parameters: { controls: { disable: true } },
  render: () => <AssistantScreen />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('1 / 2')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Next version' }));
    await expect(canvas.getByText(/three teas from light to strong/u)).toBeVisible();
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Message' }),
      'And for Monday?{Enter}',
    );
    // It asks before it changes the calendar, and screen readers hear the question at once
    await userEvent.click(await canvas.findByRole('button', { name: 'Allow' }, { timeout: 6000 }));
    await expect(
      canvas.getAllByRole('group', { name: 'Add to the calendar' }).at(-1),
    ).toHaveFocus();
    await userEvent.click(await canvas.findByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Stop' })).toBeNull());
    await expect(canvas.getAllByRole('button', { name: 'Write again' })).toHaveLength(1);
  }),
};

/** A tool in each of its states. One with something inside opens on a press. */
export const Tools: Story = {
  render: (args) => (
    <div className={s['reply']}>
      <ChatTool {...args} name="Read the file" detail="plan.md" state="running" />
      <ChatTool {...args}>Three pages were found.</ChatTool>
      <ChatTool {...args} name="Send the email" detail="to Mio" state="failed" />
      <ChatTool {...args} name="Delete the folder" detail="old-plans" state="denied" />
    </div>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('group', { name: 'Read the file' })).toHaveTextContent('Running');
    await userEvent.click(canvas.getByText('Search the web'));
    await expect(canvas.getByText('Three pages were found.')).toBeVisible();
  }),
};

/**
 * A tool that waits for the person. The buttons go away with the answer, so the focus goes to the
 * tool. In a `ChatMessages`, a screen reader hears the question when it comes, and then what became
 * of the tool.
 */
export const Approval: Story = {
  args: { name: 'Send the email', detail: 'to Mio', question: 'Send this email to Mio?' },
  render: function Asking(args) {
    const [state, setState] = useState<ChatToolState>('waiting');
    return (
      <ChatTool
        {...args}
        state={state}
        onAllow={() => setState('done')}
        onDeny={() => setState('denied')}
      />
    );
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const tool = canvas.getByRole('group', { name: 'Send the email' });
    await expect(tool).toHaveTextContent('Waiting for your answer');
    await userEvent.click(canvas.getByRole('button', { name: 'Don’t allow' }));
    await expect(tool).toHaveTextContent('Not run');
    await expect(tool).toHaveFocus();
  }),
};

/** What the assistant thought, and the pages of its answer: one line each until they are opened. */
export const ThoughtAndSources: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className={s['reply']}>
      <ChatReasoning label="Thought for 4 seconds">
        The tasting is on Friday afternoon. I need teas that differ clearly.
      </ChatReasoning>
      <ChatSources items={[...SOURCES, TRAP]} open />
    </div>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Thought for 4 seconds'));
    await expect(canvas.getByText(/teas that differ clearly/u)).toBeVisible();
    await expect(canvas.getByText('3 sources')).toBeVisible();
    await expect(canvas.getAllByRole('link')).toHaveLength(2);
  }),
};

/** Below a reply: its versions, and whether it was good. Above it, the question open for changes. */
export const ReplyActions: Story = {
  parameters: { controls: { disable: true } },
  render: function Actions() {
    const [index, setIndex] = useState(1);
    const [rating, setRating] = useState<'good' | 'bad' | undefined>(undefined);
    const [text, setText] = useState('Plan a tea tasting');
    return (
      <div className={s['reply']}>
        <ChatEdit label="Edit message" value={text} onSave={setText} onCancel={() => undefined} />
        <ChatMessage
          name="Soroe"
          actions={
            <>
              <ChatBranch index={index} count={3} onChange={setIndex} />
              <ChatFeedback value={rating} onChange={setRating} />
            </>
          }
        >
          {text}
        </ChatMessage>
      </div>
    );
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Next version' }));
    await expect(canvas.getByText('3 / 3')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Good reply' }));
    await expect(canvas.getByRole('button', { name: 'Good reply' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const field = canvas.getByRole('textbox', { name: 'Edit message' });
    await userEvent.type(field, ' for Friday{Control>}{Enter}{/Control}');
    await expect(canvas.getByRole('article')).toHaveTextContent('Plan a tea tasting for Friday');
  }),
};
