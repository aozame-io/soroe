/** @jsxImportSource #jsx */
import { EllipsisIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import {
  ConversationList,
  Empty,
  Menu,
  MenuItem,
  type Conversation,
  type ConversationListProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

import s from './layout.module.css';

const ITEMS: readonly Conversation[] = [
  {
    id: 'trip',
    name: 'Trip to Kyoto',
    group: true,
    pinned: true,
    mentioned: true,
    unread: 2,
    time: '10:46',
    text: '@Aoi Tanaka can you book the lunch?',
  },
  { id: 'chloe', name: 'Chloé Martin', online: true, typing: true, time: '9:12' },
  {
    id: 'team',
    name: 'Design team',
    group: true,
    muted: true,
    unread: 128,
    time: 'Yesterday',
    text: 'The new icons are in.',
  },
  { id: 'dana', name: 'Dana Kim', draft: 'About tomorrow,', time: 'Monday' },
];

/**
 * The conversations of a messaging app. A row has the last message, or who is writing, or what was
 * written and not sent, and how many messages are unread.
 *
 * - The app keeps the order: put the pinned ones first, then the newest
 * - A row is a button, or a link with `href`. What the icons and the dot say is also there as words
 * - What can be done with a conversation goes in `actions`, as a `Menu`
 * - `loading` and `error` stand in place of the rows, or below those that are already there
 */
const meta: Meta<ConversationListProps> = {
  title: 'Components/ConversationList',
  component: ConversationList,
  args: { label: 'Conversations', items: ITEMS, selected: 'chloe', onSelect: fn() },
  argTypes: { actions: { control: false }, empty: { control: false } },
  render: function Chosen(args) {
    const [selected, setSelected] = useState(args.selected ?? '');
    return (
      <div className={s['side']}>
        <ConversationList
          {...args}
          selected={selected}
          onSelect={(id) => {
            setSelected(id);
            args.onSelect?.(id);
          }}
        />
      </div>
    );
  },
};
export default meta;

export const Default: StoryObj<ConversationListProps> = {
  play: inEnglish(async ({ args, canvas, userEvent }) => {
    const trip = canvas.getByRole('button', { name: /Trip to Kyoto.*Pinned.*2 unread/u });
    await userEvent.click(trip);
    await expect(args.onSelect).toHaveBeenCalledWith('trip');
    await expect(trip).toHaveAttribute('aria-current', 'true');
  }),
};

/** With a `Menu` at the end of each row. */
export const Actions: StoryObj<ConversationListProps> = {
  args: {
    actions: () => (
      <Menu label="More" icon={<EllipsisIcon />} align="end">
        <MenuItem title="Pin" />
        <MenuItem title="Mute" />
        <MenuItem title="Mark as unread" />
      </Menu>
    ),
  },
};

/** Before the first one, or when a search finds none. */
export const Nothing: StoryObj<ConversationListProps> = {
  args: { items: [], empty: <Empty title="No conversations yet" /> },
};

/** While they are fetched. */
export const Loading: StoryObj<ConversationListProps> = {
  args: { items: [], loading: true },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading');
  }),
};

/** The rows that are there stay. `onRetry` adds the button that tries again. */
export const Failure: StoryObj<ConversationListProps> = {
  args: { error: 'The newest messages could not be loaded.', onRetry: fn() },
  play: inEnglish(async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  }),
};
