# 聊天

与助手或其他人的对话：消息列表，以及用来写下一条消息的输入框。组件只负责绘制对话，不会向任何地方发送内容。消息由应用保存，应用在 `onSend` 中与自己的服务器或模型通信，再把消息交回给组件。人与人之间需要的回应、回复、已读等，见[消息往来](./messaging.md)。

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

`Chat` 是外框，需要一个高度：窗口的高度、`Drawer` 的高度，或固定的高度。`ChatMessages` 在其中滚动，`ChatInput` 留在下方。

<!-- props: Chat ChatMessages -->

## 消息 {#messages}

`ChatMessage` 需要写消息的人的 `name`。屏幕阅读器会在正文之前读出它；在两人以上的对话中，加上 `named` 后名字会显示在消息上方。`mine` 把屏幕前的人的消息放到另一侧。`plain` 去掉气泡，用于包含标题、列表和代码的长回答。

消息本身写在 children 里。纯文字会保留换行。Markdown 由应用用自己喜欢的库绘制，再把结果放进来，例如 [`Markdown`](../markdown.md) 加上[带颜色的代码](../code.md#markdown)。

消息下方的按钮放在 `actions` 中：请使用 `IconButton` 和 `CopyButton`。随消息一起的文件以 `ChatAttachment` 的形式放在 `attachments` 中。

<!-- props: ChatMessage -->

## 一点一点到达的回复 {#a-reply-that-comes-in-piece-by-piece}

回复还在生成时，给这条消息加上 `streaming`，并随着文字到达更新 children。同一期间给 `ChatInput` 传入 `busy` 和 `onStop`：它的按钮会变成停止回复的按钮。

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

- 文字增加期间，列表停在末尾。读的人向上滚动后就不再移动，并出现回到最新消息的按钮
- 屏幕阅读器会听到回复已经开始，然后在 `streaming` 结束时听到一次完整的回复，而不是每一段
- 列表第一次绘制时已有的消息不会朗读，自己的消息也不会

## 消息的状态 {#states-of-a-message}

- `busy`：自己的消息正在发送。只有耗时稍长时，才会在消息下方显示
- `error`：出了什么问题，以及该怎么做。有 `onRetry` 时，旁边会显示重试按钮

正在加载更早的消息时，给 `ChatMessages` 传入 `loading`；没有加载成功时，传入 `error` 和 `onRetry`。它们显示在其他消息的上方。
之后到达的更早消息不会像新消息那样被朗读。加载更早消息的按钮作为第一个子元素放入。

## 输入框 {#the-field}

`ChatInput` 随文字增高，最多十二行。

- 按 Enter 发送，Shift+Enter 换行。使用 `sendOn="mod-enter"` 时，Enter 换行，Ctrl+Enter（Mac 上为 ⌘）发送，适合长文本
- 确认中文、日文或韩文输入的 Enter 不会发送
- 在没有键盘的手机或平板上，Enter 始终是换行，用按钮发送
- `onSend` 会收到去掉首尾空白的文字，输入框随即清空。空文字不会发送
- 传入 `value` 和 `onChange` 后，文字由应用保存：用于保存草稿，或用建议填入输入框

在手机上，键盘会占去半个屏幕：

- 输入框中的文字不会小于 16px，因为 iPhone 会放大文字更小的输入框
- `Chat` 的高度用 `dvh` 而不是 `vh`，这样它会在浏览器工具栏开始的地方结束
- viewport 中写有 `interactive-widget=resizes-content` 时，Android 上的 Chrome 和 Firefox 会在键盘打开期间缩小页面，输入框就留在键盘正上方。iPhone 上的 Safari 则是把页面向上移动。两种情况下，列表的高度变化时都会停在末尾

<!-- props: ChatInput -->

## 文件 {#files}

传入 `onFiles` 后，输入框会出现文件按钮，也能接收粘贴或拖放到它上面的文件。文件由应用保存，上传到应用想要的地方，并在消息发送之前通过 `attachments` 显示。有 `attachments` 时，没有文字的消息也可以发送。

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

麦克风等其他按钮放在 `tools` 中。

发送文件期间，给 `ChatAttachment` 传入 `busy`；知道进度时，再传入 0 到 1 的 `progress`。`error` 说明没有发送成功的原因，
传入 `onRetry` 后会显示重试按钮。

<!-- props: ChatAttachment -->

## 建议 {#suggestions}

`ChatSuggestions` 用按钮显示用户可以说的话：用在对话开始时，或一次回答之后。`onChoose` 会收到被按下的那一条。可以立即发送，也可以通过 `value` 填入输入框。

<!-- props: ChatSuggestions -->

<!-- translated from: 038f6932a16e -->
