# Chat

A conversation with an assistant or with other people: the messages, and the field to write the next
one. The components draw the conversation and send nothing anywhere. The app keeps the messages,
talks to its server or its model in `onSend`, and hands the messages back. What people need among themselves, such as reactions,
replies and read receipts, is in [Messaging](./messaging.md).

```tsx file=src/Assistant.tsx live=420
import { Chat, ChatInput, ChatMessage, ChatMessages } from '@soroe/ui/react';
import { useState } from 'react';

type Message = { id: number; mine: boolean; text: string };

export default function Assistant() {
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, mine: false, text: 'Hello! What are you working on?' },
  ]);
  const send = (text: string) => {
    // Here the app asks its server. This one only answers with the same words
    setMessages((all) => [
      ...all,
      { id: all.length + 1, mine: true, text },
      { id: all.length + 2, mine: false, text: `You said: ${text}` },
    ]);
  };
  return (
    <Chat style={{ height: 380 }}>
      <ChatMessages label="Conversation with the assistant">
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            name={message.mine ? 'You' : 'Assistant'}
            mine={message.mine}
          >
            {message.text}
          </ChatMessage>
        ))}
      </ChatMessages>
      <ChatInput label="Message" placeholder="Ask anything" onSend={send} />
    </Chat>
  );
}
```

`Chat` is the frame, and needs a height: that of the window, of a `Drawer`, or a fixed one. `ChatMessages`
scrolls inside it, and the `ChatInput` stays below.

<!-- props: Chat ChatMessages -->

## Messages

A `ChatMessage` has the `name` of who wrote it. Screen readers say it before the text; it shows
above the message with `named`, where more than two people write. `mine` puts the message of the
person at the screen on the other side. `plain` leaves the bubble away, for a long answer with
headings, lists and code.

The message itself is the children. Plain text keeps its line breaks. For Markdown, the app draws it
with the library it likes and puts the result in, such as [`Markdown`](../markdown.md) with
[code in colors](../code.md#markdown).

Buttons below a message go in `actions`: use `IconButton`s and a `CopyButton`. Files that came with
it go in `attachments`, as `ChatAttachment`s.

<!-- props: ChatMessage -->

## A reply that comes in piece by piece

While a reply is being written, give its message `streaming`, and change its children as the text
arrives. Give the `ChatInput` `busy` and `onStop` for the same time: its button then stops the reply.

```tsx file=src/Streaming.tsx
import { Chat, ChatInput, ChatMessage, ChatMessages } from '@soroe/ui/react';

type Props = {
  question: string;
  /** What has arrived of the answer so far. */
  answer: string;
  isArriving: boolean;
  onAsk: (text: string) => void;
  onStop: () => void;
};

export default function Streaming({ question, answer, isArriving, onAsk, onStop }: Props) {
  return (
    <Chat style={{ height: 380 }}>
      <ChatMessages label="Conversation with the assistant">
        <ChatMessage name="You" mine>
          {question}
        </ChatMessage>
        <ChatMessage name="Assistant" streaming={isArriving} plain>
          {answer}
        </ChatMessage>
      </ChatMessages>
      <ChatInput label="Message" busy={isArriving} onStop={onStop} onSend={onAsk} />
    </Chat>
  );
}
```

- The list stays at its end while the text grows. Once the reader scrolls up, nothing moves any
  more, and a button leads back to the latest message
- Screen readers hear that the reply has started, and then the whole reply once, when `streaming`
  is over. They do not hear every piece
- Messages that are there when the list is first drawn are not read, and neither are the person's own

## States of a message

- `busy`: the person's own message is on its way. It is said below the message, and only once it
  takes more than a moment
- `error`: what went wrong, and what to do about it. With `onRetry`, a button to try again shows
  beside it

Older messages that are on their way go above the others: give `ChatMessages` `loading`, and `error` with
`onRetry` when they did not come. They are not read to screen readers as new ones are. A button that asks for
them goes in as its first child.

## The field

`ChatInput` grows with its text, up to twelve lines.

- Enter sends, and Shift+Enter is a new line. With `sendOn="mod-enter"`, Enter is a new line and
  Ctrl+Enter (⌘ on a Mac) sends, which suits long texts
- The Enter that ends a conversion of Japanese, Chinese or Korean never sends
- On a phone or a tablet without a keyboard, Enter is always a new line, and the button sends
- `onSend` gets the text without the space around it, and the field is emptied. An empty text is
  not sent
- With `value` and `onChange` the app keeps the text: for a draft that is saved, or to fill the
  field from a suggestion

On a phone, the keyboard takes half of the screen:

- The text in the field is never smaller than 16px, because an iPhone zooms into a field with smaller text
- Give the `Chat` a height in `dvh`, not in `vh`, so that it ends where the bars of the browser begin
- Chrome and Firefox on Android make the page smaller while the keyboard is open when the viewport
  says `interactive-widget=resizes-content`, and the field then stays right above the keyboard. Safari
  on an iPhone moves the page up instead. In both, the list stays at its end when its height changes

<!-- props: ChatInput -->

## Files

With `onFiles`, the field gets a button for files, and takes files that are pasted or dropped on it.
The app keeps them, uploads them where it wants, and shows them in `attachments` until the message
is sent. With `attachments`, a message without text can be sent.

```tsx file=src/WithFiles.tsx
import { Chat, ChatAttachment, ChatInput, ChatMessages } from '@soroe/ui/react';
import { useState } from 'react';

export default function WithFiles() {
  const [files, setFiles] = useState<File[]>([]);
  return (
    <Chat style={{ height: 380 }}>
      <ChatMessages label="Conversation with the assistant" />
      <ChatInput
        label="Message"
        accept="image/*,.pdf"
        onFiles={(added) => setFiles((had) => [...had, ...added])}
        onSend={() => setFiles([])}
        attachments={
          files.length === 0
            ? undefined
            : files.map((file) => (
                <ChatAttachment
                  key={file.name}
                  name={file.name}
                  detail={`${Math.ceil(file.size / 1024)} KB`}
                  onRemove={() => setFiles((had) => had.filter((other) => other !== file))}
                />
              ))
        }
      />
    </Chat>
  );
}
```

More buttons, such as a microphone, go in `tools`.

While a file is sent, give its `ChatAttachment` `busy`, with `progress` from 0 to 1 when it is known. `error` says
why it was not sent, with a button for `onRetry`.

<!-- props: ChatAttachment -->

## Suggestions

`ChatSuggestions` shows things the person could say, as buttons: at the start of a conversation, or
after an answer. `onChoose` gets the one that is pressed. Send it at once, or put it into the field
with `value`.

<!-- props: ChatSuggestions -->
