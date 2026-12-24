# 消息往来

像消息应用那样，供人与人交流的组件：对话列表、回应、回复、已读、正在输入和提及。它们与绘制消息和输入框的[聊天](./chat.md)组件一起使用。组件不会向任何地方发送内容：消息由应用保存，再传给组件。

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

目录中的 `Examples/Messaging app` 有一个可以复制的完整界面：对话列表和打开的对话并排，在手机上只显示其中一个。

## 对话列表 {#the-list-of-conversations}

`ConversationList` 为每个对话显示一行。对方正在输入（`typing`）或有未发送的草稿（`draft`）时，会代替最后一条消息（`text`）显示。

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

- 顺序由应用决定。先放 `pinned` 的对话，再按从新到旧排列
- 每一行是按钮。如果应用中每个对话都有自己的页面，传入 `href` 就会成为链接
- `actions` 可以在每行末尾放置内容，例如用于置顶、静音或退出的 `Menu`
- 圆点和图标的含义也会以文字告诉读屏软件
- 获取对话期间传入 `loading`，没有获取到时传入 `error` 和 `onRetry`。已有的对话会保留，文字显示在它们下方。`empty` 用于一个对话都没有的时候

<!-- props: ConversationList -->

## 连续的消息 {#messages-that-belong-together}

同一个人接着写的消息，加上 `joined`。它会靠近上一条消息，并且不显示名字和头像。在消息之间，`ChatDivider` 表示新的一天从哪里开始，加上 `unread` 则表示新消息从哪里开始。`ChatEvent` 说明发生了什么：有人加入、消息被删除。

<!-- props: ChatDivider ChatEvent -->

## 回应 {#reactions}

`ChatReactions` 放在消息的 `actions` 中。按下回应会加上自己的一份，再按一次则收回：`onToggle` 会收到表情，由应用修改 `count` 和 `mine`。`names` 是做出回应的人。

`ReactionButton` 会打开几个可选的表情。放在消息的 `tools` 中时，指针或焦点在消息上就会显示在气泡旁边，在触摸屏上始终显示。

<!-- props: ChatReactions ReactionButton -->

## 回复 {#replies}

`ChatQuote` 简短地显示另一条消息。在回复的消息中，把它放在正文的开头。放在消息和输入框之间并传入 `onRemove` 时，它表示正在回复哪条消息。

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

传入 `label` 和 `icon`，它也可以用作消息上方的置顶栏。`onOpen` 会让它成为按钮，用来跳转到原消息。

如果回复与对话分开保存，`ChatReplies` 会显示回复的数量，按下即可打开。

<!-- props: ChatQuote ChatReplies -->

## 已读和正在输入 {#read-and-writing}

`ChatReceipt` 说明自己的消息到了哪一步：`sent`、`delivered` 或 `read`。在群组中，传入已读人数（`count`）或已读的人（`people`）。在最后一条消息下方放一个就够了。

`ChatTyping` 说明谁正在输入。没有人输入时也把它留在消息和输入框之间：这一行的高度不变，画面就不会移动。有人开始输入时读屏软件会读出，之后又有人加入时不会再读。

<!-- props: ChatReceipt ChatTyping -->

## 提及和链接 {#mentions-and-links}

用 `ChatMentions` 包住 `ChatInput`。输入 `@` 会打开人员列表：用方向键移动，Enter 或 Tab 选定，Escape 关闭。列表打开时，Enter 不会发送消息。

`ChatText` 绘制带链接的消息文本，并突出显示 `mentions` 中的名字。`me` 中的名字指读者本人，会更加突出。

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

- 只有以 `http://` 和 `https://` 开头的地址会成为链接，并在新标签页中打开
- `@Adam` 和 `mail@Ada` 中的 `@Ada` 不算提及。全角的 `＠` 也可以使用

<!-- props: ChatMentions ChatText -->

<!-- translated from: fda34bdd3ec9 -->
