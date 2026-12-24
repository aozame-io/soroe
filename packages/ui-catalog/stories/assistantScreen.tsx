/** @jsxImportSource #jsx */
import { PencilIcon, PlusIcon, ReloadIcon } from '@soroe/icons';
import { Markdown } from '@soroe/markdown/preact';
import {
  Avatar,
  Button,
  Chat,
  ChatBranch,
  ChatEdit,
  ChatFeedback,
  ChatInput,
  ChatMessage,
  ChatMessages,
  ChatReasoning,
  ChatSources,
  ChatSuggestions,
  ChatTool,
  CopyButton,
  IconButton,
  NavList,
  Select,
} from '@soroe/ui/preact';

import {
  SOURCES,
  isComing,
  shownOf,
  useAssistant,
  type Assistant,
  type Turn,
} from './assistantScript';

import s from './layout.module.css';

const CHATS = [
  { title: 'Tea tasting on Friday', href: '#tea', current: true },
  { title: 'Names for the new blend', href: '#names' },
  { title: 'Letter to the supplier', href: '#letter' },
];

/** One question with the reply that shows for it. */
function TurnOf({ turn, chat, isLast }: { turn: Turn; chat: Assistant; isLast: boolean }) {
  const reply = shownOf(turn);
  const isDone = reply.phase === 'done';
  const hasSearched = reply.phase !== 'thinking';
  return (
    <>
      {turn.isEdited ? (
        <ChatEdit
          label="Edit message"
          value={turn.question}
          onSave={(text) => chat.ask(turn.id, text)}
          onCancel={() => chat.edit(turn.id, false)}
        />
      ) : (
        <ChatMessage
          name="You"
          mine
          actions={
            <IconButton
              icon={<PencilIcon />}
              label="Edit message"
              size="s"
              onClick={() => chat.edit(turn.id, true)}
            />
          }
        >
          {turn.question}
        </ChatMessage>
      )}
      <ChatMessage
        name="Soroe"
        plain
        avatar={<Avatar name="Soroe" size="s" />}
        streaming={isComing(reply)}
        actions={
          isDone ? (
            <>
              <ChatBranch
                index={turn.shown}
                count={turn.replies.length}
                onChange={(shown) => chat.show(turn.id, shown)}
              />
              {reply.text === '' ? null : <CopyButton text={reply.text} />}
              {isLast ? (
                <IconButton
                  icon={<ReloadIcon />}
                  label="Write again"
                  size="s"
                  onClick={() => chat.again(turn.id)}
                />
              ) : null}
              <ChatFeedback value={turn.rating} onChange={(rating) => chat.rate(turn.id, rating)} />
            </>
          ) : undefined
        }
      >
        <div className={s['reply']}>
          <ChatReasoning streaming={reply.phase === 'thinking'}>{reply.thought}</ChatReasoning>
          {hasSearched ? (
            <ChatTool
              name="Search the web"
              detail="tea tasting order"
              state={reply.phase === 'searching' ? 'running' : 'done'}
            />
          ) : null}
          {hasSearched && reply.phase !== 'searching' ? (
            <ChatTool
              name="Add to the calendar"
              detail="Friday, 3 pm"
              state={
                reply.phase === 'asking' ? 'waiting' : reply.allowed === false ? 'denied' : 'done'
              }
              question="Add “Tea tasting” to your calendar on Friday at 3 pm?"
              onAllow={() => chat.answer(true)}
              onDeny={() => chat.answer(false)}
            />
          ) : null}
          {reply.text === '' ? null : <Markdown text={reply.text} headingLevel={3} />}
          {isDone && reply.text !== '' ? <ChatSources items={SOURCES} newTab /> : null}
        </div>
      </ChatMessage>
    </>
  );
}

/** A whole screen with an assistant, for the story that shows all the parts together. */
export function AssistantScreen() {
  const chat = useAssistant();
  return (
    <div className={s['assistant']}>
      <div className={s['assistant-side']}>
        <Button>
          <PlusIcon /> New chat
        </Button>
        <NavList label="Chats" items={CHATS} />
      </div>
      <Chat className={s['assistant-main']}>
        <div className={s['assistant-head']}>
          <Select aria-label="Model" size="s">
            <option>Soroe Quick</option>
            <option>Soroe Careful</option>
          </Select>
        </div>
        <ChatMessages label="Conversation with Soroe">
          {chat.turns.map((turn, at) => (
            <TurnOf key={turn.id} turn={turn} chat={chat} isLast={at === chat.turns.length - 1} />
          ))}
          {chat.isBusy || chat.isAsking ? null : (
            <ChatSuggestions
              label="Suggestions"
              items={['Add a fourth tea', 'Make it shorter']}
              onChoose={chat.send}
            />
          )}
        </ChatMessages>
        <ChatInput
          label="Message"
          placeholder="Ask anything"
          busy={chat.isBusy}
          disabled={chat.isAsking}
          onSend={chat.send}
          onStop={chat.stop}
        />
      </Chat>
    </div>
  );
}
