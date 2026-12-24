/** @jsxImportSource #jsx */
import { EllipsisIcon } from '@soroe/icons';
import {
  ConversationList,
  Empty,
  Heading,
  Menu,
  MenuItem,
  SearchField,
  type Conversation as Row,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { Conversation } from './Conversation';
import { useTalks, type Talk } from './talks';

import s from './messenger.module.css';

const rowOf = (talk: Talk): Row => ({ ...talk, text: talk.messages.at(-1)?.text });

/** What the list says of a conversation: its last message, those that are pinned first. */
function rowsOf(talks: readonly Talk[], search: string): Row[] {
  const wanted = search.trim().toLowerCase();
  return talks
    .filter((talk) => talk.name.toLowerCase().includes(wanted))
    .map(rowOf)
    .toSorted((a, b) => Number(b.pinned === true) - Number(a.pinned === true));
}

/** A messaging app: the conversations beside the one that is open, or one of the two on a phone. */
export function Messenger() {
  const { talks, change, open, react, remove, send } = useTalks();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | undefined>('trip');
  const talk = talks.find(({ id }) => id === selected);
  const menuOf = ({ id, pinned = false, muted = false }: Row) => (
    <Menu label="More" icon={<EllipsisIcon />} align="end">
      <MenuItem
        title={pinned ? 'Unpin' : 'Pin'}
        onClick={() => change(id, () => ({ pinned: !pinned }))}
      />
      <MenuItem
        title={muted ? 'Unmute' : 'Mute'}
        onClick={() => change(id, () => ({ muted: !muted }))}
      />
      <MenuItem title="Mark as unread" onClick={() => change(id, () => ({ unread: 1 }))} />
    </Menu>
  );
  return (
    <div className={s['messenger']} data-open={talk === undefined ? undefined : ''}>
      <nav className={s['list']} aria-label="Conversations">
        <Heading level={1}>Messages</Heading>
        <SearchField
          aria-label="Search conversations"
          placeholder="Search"
          value={search}
          onInput={(e: { currentTarget: HTMLInputElement }) => setSearch(e.currentTarget.value)}
        />
        <ConversationList
          label="Conversations"
          items={rowsOf(talks, search)}
          {...(selected === undefined ? {} : { selected })}
          onSelect={(id) => {
            setSelected(id);
            open(id);
          }}
          empty={<Empty title="No conversation has this name" />}
          actions={menuOf}
        />
      </nav>
      {talk === undefined ? (
        <div className={s['none']}>
          <Empty title="Choose a conversation" />
        </div>
      ) : (
        <Conversation
          key={talk.id}
          talk={talk}
          onSend={(text, replyTo) => send(talk, text, replyTo)}
          onReact={(id, emoji) => react(talk.id, id, emoji)}
          onRemove={(id) => remove(talk.id, id)}
          onBack={() => setSelected(undefined)}
        />
      )}
    </div>
  );
}
