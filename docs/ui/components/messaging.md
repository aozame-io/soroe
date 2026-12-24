# Messaging

What people need to talk with each other, as in a messaging app: a list of conversations, reactions,
replies, who has read a message, who is writing, and mentions. These components go with the ones of
[Chat](./chat.md), which draw the messages and the field. They send nothing anywhere: the app keeps
the messages and hands them back.

```tsx file=src/Team.tsx live=420
import {
  Avatar,
  Chat,
  ChatDivider,
  ChatInput,
  ChatMessage,
  ChatMessages,
  ChatReactions,
  ChatReceipt,
  ReactionButton,
  type Reaction,
} from '@soroe/ui/react';
import { useState } from 'react';

const ada = <Avatar name="Ada Lovelace" size="s" isNamed />;

export default function Team() {
  const [reactions, setReactions] = useState<Reaction[]>([
    { emoji: '👍', count: 2, names: ['Grace', 'Ben'] },
  ]);
  const toggle = (emoji: string) => {
    // Here the app tells its server. This one only counts
    const had = reactions.find((item) => item.emoji === emoji);
    if (had === undefined) setReactions([...reactions, { emoji, count: 1, mine: true }]);
    else {
      const next = { ...had, mine: !had.mine, count: had.count + (had.mine ? -1 : 1) };
      setReactions(reactions.map((item) => (item === had ? next : item)));
    }
  };
  return (
    <Chat style={{ height: 380 }}>
      <ChatMessages label="Design team">
        <ChatDivider>Today</ChatDivider>
        <ChatMessage name="Ada Lovelace" named avatar={ada} time="10:42">
          The new icons are in.
        </ChatMessage>
        <ChatMessage
          name="Ada Lovelace"
          joined
          avatar={ada}
          tools={<ReactionButton emojis={['👍', '🎉', '❤️']} onChoose={toggle} />}
          actions={<ChatReactions items={reactions} onToggle={toggle} />}
        >
          Can someone look at them today?
        </ChatMessage>
        <ChatMessage name="You" mine time="10:46" actions={<ChatReceipt state="read" />}>
          I will, after lunch.
        </ChatMessage>
      </ChatMessages>
      <ChatInput label="Message" onSend={() => undefined} />
    </Chat>
  );
}
```

The catalog has a whole screen to copy, with the list, the conversation, and one of the two on a phone:
`Examples/Messaging app`.

## The list of conversations

`ConversationList` shows a row for each conversation. In place of the last message (`text`) it says who
is writing (`typing`) or what was written and not sent (`draft`).

```tsx file=src/Inbox.tsx live=260
import { ConversationList } from '@soroe/ui/react';
import { useState } from 'react';

export default function Inbox() {
  const [open, setOpen] = useState('ada');
  return (
    <ConversationList
      label="Conversations"
      selected={open}
      onSelect={setOpen}
      items={[
        { id: 'ada', name: 'Ada Lovelace', online: true, text: 'See you there!', time: '10:42' },
        { id: 'team', name: 'Design team', group: true, unread: 3, text: 'Lunch?', time: '9:12' },
        { id: 'ben', name: 'Ben Okafor', draft: 'About tomorrow', time: 'Monday' },
      ]}
    />
  );
}
```

- The app decides the order. Put the `pinned` ones first, then the newest
- A row is a button. With `href` it is a link, for an app with a page for each conversation
- `actions` puts something at the end of each row, such as a `Menu` to pin, mute or leave
- What the dot and the icons mean is also there as words, for screen readers
- While they are fetched, give it `loading`, and `error` with `onRetry` when they did not come. Conversations that are there stay, and the words go below them. `empty` is for when there are none

<!-- props: ConversationList -->

## Messages that belong together

Give a message `joined` when the same person wrote the one before it. It moves closer, without the
name and the avatar. Between messages, `ChatDivider` shows where a day begins, and with `unread` where
the new messages do. `ChatEvent` says what happened: someone joined, a message was deleted.

<!-- props: ChatDivider ChatEvent -->

## Reactions

`ChatReactions` goes in the `actions` of a message. A press on a reaction adds the person or takes them
back: `onToggle` gets the emoji, and the app changes the `count` and `mine`. `names` says who reacted.

`ReactionButton` opens a few emoji to choose from. In the `tools` of a message it shows beside the
bubble while the pointer or the focus is on the message, and always on a touch screen.

<!-- props: ChatReactions ReactionButton -->

## Replies

`ChatQuote` shows another message in short. Put it at the top of a message that replies to it. Between
the messages and the field, with `onRemove`, it shows what is being replied to.

```tsx file=src/Reply.tsx
import { Chat, ChatInput, ChatMessage, ChatMessages, ChatQuote } from '@soroe/ui/react';
import { useState } from 'react';

type Message = { id: string; name: string; text: string; replyTo?: Message };

type Props = {
  messages: Message[];
  onSend: (text: string, replyTo: Message | undefined) => void;
};

export default function Reply({ messages, onSend }: Props) {
  const [replyTo, setReplyTo] = useState<Message>();
  return (
    <Chat style={{ height: 380 }}>
      <ChatMessages label="Design team">
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            name={message.name}
            actions={<button onClick={() => setReplyTo(message)}>Reply</button>}
          >
            {message.replyTo && (
              <ChatQuote name={message.replyTo.name}>{message.replyTo.text}</ChatQuote>
            )}
            {message.text}
          </ChatMessage>
        ))}
      </ChatMessages>
      {replyTo && (
        <ChatQuote name={replyTo.name} onRemove={() => setReplyTo(undefined)}>
          {replyTo.text}
        </ChatQuote>
      )}
      <ChatInput
        label="Message"
        onSend={(text) => {
          onSend(text, replyTo);
          setReplyTo(undefined);
        }}
      />
    </Chat>
  );
}
```

With `label` and `icon` it is also the bar above the messages for one that is pinned. `onOpen` makes it
a button that leads to the message.

Where replies are kept apart from the conversation, `ChatReplies` shows how many there are and opens
them.

<!-- props: ChatQuote ChatReplies -->

## Read, and writing

`ChatReceipt` says how far the person's own message got: `sent`, `delivered` or `read`. In a group, give
it the `count` of those who read it, or the `people`. One below the last message is enough.

`ChatTyping` says who is writing. Keep it between the messages and the field also while nobody is: the
line keeps its height, so nothing moves. Screen readers hear it when somebody starts, not for each
person who joins in.

<!-- props: ChatReceipt ChatTyping -->

## Mentions and links

`ChatMentions` goes around a `ChatInput`. Writing `@` opens a list of people: the arrows go through it,
Enter or Tab takes one, Escape closes it. While the list is open, Enter does not send.

`ChatText` draws the text of a message with links, and with the names in `mentions` standing out. Those
in `me` mean the reader, and stand out more.

```tsx file=src/Mentions.tsx live=300
import {
  Chat,
  ChatInput,
  ChatMentions,
  ChatMessage,
  ChatMessages,
  ChatText,
} from '@soroe/ui/react';
import { useState } from 'react';

const people = [
  { name: 'Ada Lovelace', detail: 'Development' },
  { name: 'Grace Hopper', detail: 'Design' },
  { name: 'everyone', detail: 'All in this conversation' },
];

export default function Mentions() {
  const [texts, setTexts] = useState(['@Ada Lovelace the plan is at https://example.com/plan']);
  return (
    <Chat style={{ height: 280 }}>
      <ChatMessages label="Design team">
        {texts.map((text, i) => (
          <ChatMessage key={i} name="You" mine>
            <ChatText mentions={people.map((person) => person.name)}>{text}</ChatText>
          </ChatMessage>
        ))}
      </ChatMessages>
      <ChatMentions label="People to mention" people={people}>
        <ChatInput
          label="Message"
          placeholder="Write @"
          onSend={(text) => setTexts([...texts, text])}
        />
      </ChatMentions>
    </Chat>
  );
}
```

- Only `http://` and `https://` addresses become links. They open in a new tab
- `@Ada` is not found in `@Adam` or in `mail@Ada`. The full-width `＠` works too

<!-- props: ChatMentions ChatText -->
