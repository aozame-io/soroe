/** @jsxImportSource #jsx */
import {
  Chat,
  ChatAttachment,
  ChatInput,
  ChatMessage,
  ChatMessages,
  type ChatInputProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import s from './layout.module.css';

/** A conversation whose older messages did not come at first. */
export function History(args: ChatInputProps) {
  const [state, setState] = useState<'failed' | 'loading' | 'ready'>('failed');
  return (
    <Chat className={s['chat']}>
      <ChatMessages
        label="Conversation with the team"
        loading={state === 'loading' ? 'Loading older messages' : false}
        error={state === 'failed' ? 'The older messages could not be loaded.' : undefined}
        onRetry={() => {
          setState('loading');
          setTimeout(() => setState('ready'), 600);
        }}
      >
        {state === 'ready' ? (
          <ChatMessage key="old" name="Ada Lovelace" named time="10:42">
            Has anyone looked at the new colors?
          </ChatMessage>
        ) : null}
        <ChatMessage key="new" name="You" mine time="10:46">
          Thank you!
        </ChatMessage>
      </ChatMessages>
      <ChatInput
        {...args}
        placeholder="Write to the team"
        onSend={() => undefined}
        attachments={
          <>
            <ChatAttachment name="Report.pdf" busy progress={0.4} onRemove={() => undefined} />
            <ChatAttachment
              name="Shot.png"
              error="Too large."
              onRetry={() => undefined}
              onRemove={() => undefined}
            />
          </>
        }
      />
    </Chat>
  );
}
