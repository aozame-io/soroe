/** @jsxImportSource #jsx */
import {
  ArrowLeftIcon,
  CopyIcon,
  CornerDownLeftIcon,
  EllipsisIcon,
  PinIcon,
  TrashIcon,
  UserPlusIcon,
} from '@soroe/icons';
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
  ChatText,
  ChatTyping,
  IconButton,
  Menu,
  MenuItem,
  ReactionButton,
} from '@soroe/ui/preact';

import { useState, type ReactNode } from '#jsx';

import { ME, type Message, type Talk } from './talks';

import s from './messenger.module.css';

const QUICK = [
  { emoji: '👍', label: 'Thumbs up' },
  { emoji: '❤️', label: 'Heart' },
  { emoji: '😂', label: 'Laughing' },
  { emoji: '🎉', label: 'Party' },
  { emoji: '🙏', label: 'Thank you' },
];

const goTo = (id: string): void =>
  document.querySelector(`#message-${CSS.escape(id)}`)?.scrollIntoView({ block: 'center' });

export type ConversationProps = {
  talk: Talk;
  onSend: (text: string, replyTo?: string) => void;
  onReact: (id: string, emoji: string) => void;
  onRemove: (id: string) => void;
  /** On a narrow screen: back to the list. */
  onBack: () => void;
};

/** One conversation: who it is with, the messages and the field. Give it `key={talk.id}`. */
export function Conversation({ talk, onSend, onReact, onRemove, onBack }: ConversationProps) {
  const [replyTo, setReplyTo] = useState<Message | undefined>(undefined);
  const { messages, members } = talk;
  const byId = (id: string | undefined) => messages.find((message) => message.id === id);
  const lastMine = messages.findLast((message) => message.name === ME);
  const pinned = byId(talk.pinnedMessage);

  const draw = (message: Message, i: number): ReactNode => {
    const { id, name, text, reactions = [] } = message;
    const before = messages[i - 1];
    const isMine = name === ME;
    const quoted = byId(message.replyTo);
    const isNew = id === talk.newFrom;
    const isNextDay = before?.day !== message.day;
    const goesOn = before?.name === name && before.event !== true && !isNew && !isNextDay;
    return (
      <div key={id} id={`message-${id}`} className={s['entry']}>
        {isNextDay ? <ChatDivider>{message.day}</ChatDivider> : null}
        {isNew ? <ChatDivider unread>New messages</ChatDivider> : null}
        {message.event === true ? (
          <ChatEvent icon={<UserPlusIcon />}>{text}</ChatEvent>
        ) : (
          <ChatMessage
            name={name}
            mine={isMine}
            joined={goesOn}
            named={!isMine && members.length > 1}
            time={goesOn ? undefined : message.time}
            avatar={isMine ? undefined : <Avatar name={name} size="s" isNamed />}
            tools={
              <>
                <ReactionButton emojis={QUICK} onChoose={(emoji) => onReact(id, emoji)} />
                <Menu label="More" icon={<EllipsisIcon />} align="end">
                  <MenuItem
                    title="Reply"
                    icon={<CornerDownLeftIcon />}
                    onClick={() => setReplyTo(message)}
                  />
                  <MenuItem
                    title="Copy"
                    icon={<CopyIcon />}
                    onClick={() => void navigator.clipboard.writeText(text)}
                  />
                  {isMine ? (
                    <MenuItem title="Delete" icon={<TrashIcon />} onClick={() => onRemove(id)} />
                  ) : null}
                </Menu>
              </>
            }
            actions={
              <>
                <ChatReactions items={reactions} onToggle={(emoji) => onReact(id, emoji)} />
                {message === lastMine && message.state !== undefined ? (
                  <ChatReceipt state={message.state} />
                ) : null}
              </>
            }
          >
            {quoted === undefined ? null : (
              <ChatQuote name={quoted.name} onOpen={() => goTo(quoted.id)}>
                {quoted.text}
              </ChatQuote>
            )}
            <ChatText mentions={[...members, 'everyone']} me={[ME]}>
              {text}
            </ChatText>
          </ChatMessage>
        )}
      </div>
    );
  };

  return (
    <section className={s['conversation']} aria-label={talk.name}>
      <header className={s['head']}>
        <span className={s['back']}>
          <IconButton icon={<ArrowLeftIcon />} label="All conversations" onClick={onBack} />
        </span>
        <Avatar name={talk.name} square={talk.group === true} isNamed />
        <h2 className={s['title']}>{talk.name}</h2>
      </header>
      {pinned === undefined ? null : (
        <div className={s['pinned']}>
          <ChatQuote
            name={pinned.name}
            label="Pinned"
            icon={<PinIcon />}
            onOpen={() => goTo(pinned.id)}
          >
            {pinned.text}
          </ChatQuote>
        </div>
      )}
      <Chat className={s['chat']}>
        <ChatMessages label="Messages">{messages.map(draw)}</ChatMessages>
        <ChatTyping names={talk.typing === true ? members.slice(0, 1) : []} />
        {replyTo === undefined ? null : (
          <ChatQuote name={replyTo.name} onRemove={() => setReplyTo(undefined)}>
            {replyTo.text}
          </ChatQuote>
        )}
        <ChatMentions
          label="People to mention"
          people={[
            ...members.map((name) => ({ name })),
            { name: 'everyone', detail: 'All who are in this conversation' },
          ]}
        >
          <ChatInput
            label="Message"
            placeholder="Write a message"
            onSend={(text) => {
              onSend(text, replyTo?.id);
              setReplyTo(undefined);
            }}
          />
        </ChatMentions>
      </Chat>
    </section>
  );
}
