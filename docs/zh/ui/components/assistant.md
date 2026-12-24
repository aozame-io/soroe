# 与助手对话

与助手对话时，除消息之外要显示的内容：它的思考过程、用过的工具和需要先询问的工具、回答所依据的网页，以及回复下方的按钮。它们都放在助手的 [`ChatMessage`](./chat.md) 里。它们都不与模型通信：无论应用使用哪家服务或哪个库，都由应用把模型发来的内容交给组件。

```tsx file=src/Reply.tsx live=460
import {
  ChatBranch,
  ChatFeedback,
  ChatMessage,
  ChatReasoning,
  ChatSources,
  ChatTool,
  CopyButton,
  type ChatRating,
  type ChatToolState,
} from '@soroe/ui/react';
import { useState } from 'react';

const ANSWERS = [
  'Sencha first, then oolong, then Assam.',
  'From the lightest tea to the strongest.',
];

export default function Reply() {
  const [calendar, setCalendar] = useState<ChatToolState>('waiting');
  const [version, setVersion] = useState(0);
  const [rating, setRating] = useState<ChatRating | undefined>(undefined);
  const answer = ANSWERS[version] ?? '';
  return (
    <ChatMessage
      name="Assistant"
      plain
      actions={
        <>
          <ChatBranch index={version} count={ANSWERS.length} onChange={setVersion} />
          <CopyButton text={answer} />
          <ChatFeedback value={rating} onChange={setRating} />
        </>
      }
    >
      <ChatReasoning label="Thought for 4 seconds">
        The tasting is on Friday. I need the order of the teas and a free hour.
      </ChatReasoning>
      <ChatTool name="Search the web" detail="tea tasting order">
        Two pages were found.
      </ChatTool>
      <ChatTool
        name="Add to the calendar"
        detail="Friday, 3 pm"
        state={calendar}
        question="Add “Tea tasting” to your calendar on Friday at 3 pm?"
        onAllow={() => setCalendar('done')}
        onDeny={() => setCalendar('denied')}
      />
      <p>{answer}</p>
      <ChatSources
        items={[
          { title: 'Water temperature for green tea', href: 'https://example.com/green' },
          { title: 'How long to steep oolong', href: 'https://example.org/oolong' },
        ]}
      />
    </ChatMessage>
  );
}
```

这类画面的其余部分由原有的组件完成：

- 回答本身由 [`Markdown`](../markdown.md) 绘制，内容到达期间也可以
- 停止回复、文件、建议，以及发送失败的消息和重试按钮，见[对话](./chat.md)
- 模型用 `Select` 或 `Menu` 选择，对话列表用 `NavList`
- 重新生成回复是 `actions` 里的一个 `IconButton`，放在 `CopyButton` 旁边

## 助手的思考过程 {#what-the-assistant-thought}

`ChatReasoning` 把思考过程折叠在一行下面。带 `streaming` 时它是展开的，这一行显示 `Thinking`。结束后它会收起，除非用户自己展开或收起过。花了多长时间用 `label` 来说明。

<!-- props: ChatReasoning -->

## 工具 {#tools}

`ChatTool` 是助手在书写之外做的一件事：一次搜索、计算，或对其他服务的调用。`name` 用文字说明它做什么，`detail` 说明调用时传入了什么。`state` 是以下五种之一：

- `running`：正在运行
- `waiting`：用户允许后才运行
- `done`：已完成，不传时就是这个状态
- `failed`：失败
- `denied`：用户没有允许，所以没有运行

传入和返回的内容放在 children 里，按下工具之前保持折叠。

### 先询问 {#asking-first}

给 `waiting` 的工具传入 `onAllow` 和 `onDeny`，它会在 `question` 下方显示两个按钮。组件不会运行任何东西，也不保存回答：由应用告诉模型，并设置下一个 `state`。凡是无法撤销、会向他人发送内容或需要花钱的操作，都应先询问。

回答后按钮会消失，所以焦点移到工具上。在 `ChatMessages` 里，工具一询问，屏幕阅读器就会听到它的名称和它正在等待，而不必等到回复结束；之后也会听到工具的结果。

<!-- props: ChatTool -->

## 来源 {#sources}

`ChatSources` 列出回答所依据的网页，顺序与回答中使用的编号一致。模型可能写出任何地址。只有网页地址（`https:`、`http:`）或本站地址会成为链接，其余只显示为文字。加上 `newTab` 后，对话会保持打开。

<!-- props: ChatSources -->

## 回复下方 {#below-a-reply}

`ChatBranch` 在一条消息的各个版本之间切换：用户要求重写后得到的多个回复，或修改过的问题的各个文本。版本由应用保存，并显示 `index` 对应的那一个。只有一个版本时什么也不绘制。`ChatFeedback` 是表示回答好与不好的两个按钮，再按一次已选的按钮即可取消。

<!-- props: ChatBranch ChatFeedback -->

## 修改问题 {#changing-a-question}

修改用户的消息时，`ChatEdit` 放在这条消息的位置。焦点从输入框开始。按住 Ctrl 或 ⌘ 再按 Enter 发送，按 Escape 则保持原样。在 `onSave` 里，应用通常会删掉这条消息之后的内容，再向模型提问。

```tsx file=src/Question.tsx
import { PencilIcon } from '@soroe/icons/react';
import { ChatEdit, ChatMessage, IconButton } from '@soroe/ui/react';
import { useState } from 'react';

export default function Question({ ask }: { ask: (text: string) => void }) {
  const [text, setText] = useState('Plan a tea tasting');
  const [isEdited, setIsEdited] = useState(false);
  if (!isEdited) {
    return (
      <ChatMessage
        name="You"
        mine
        actions={
          <IconButton
            icon={<PencilIcon />}
            label="Edit message"
            onClick={() => setIsEdited(true)}
          />
        }
      >
        {text}
      </ChatMessage>
    );
  }
  return (
    <ChatEdit
      label="Edit message"
      value={text}
      onCancel={() => setIsEdited(false)}
      onSave={(next) => {
        setText(next);
        setIsEdited(false);
        ask(next);
      }}
    />
  );
}
```

<!-- props: ChatEdit -->

## 把模型发来的内容交给组件 {#from-what-a-model-sends}

各家服务对回复各部分的叫法不同，但发来的大多是同样的几种。在应用里把它们存成一个列表，每一种用对应的组件绘制：

```tsx file=src/Parts.tsx
import { ChatReasoning, ChatTool, type ChatToolState } from '@soroe/ui/react';

export type Part =
  | { kind: 'thought'; text: string; isComing: boolean }
  | { kind: 'tool'; id: string; name: string; input: string; state: ChatToolState; output?: string }
  | { kind: 'text'; text: string };

type Props = {
  parts: Part[];
  /** Tells the model the answer to a tool that asked first. */
  onAnswer: (id: string, isAllowed: boolean) => void;
};

export default function Parts({ parts, onAnswer }: Props) {
  return (
    <>
      {parts.map((part, at) => {
        if (part.kind === 'thought') {
          return (
            <ChatReasoning key={at} streaming={part.isComing}>
              {part.text}
            </ChatReasoning>
          );
        }
        if (part.kind === 'tool') {
          return (
            <ChatTool
              key={part.id}
              name={part.name}
              detail={part.input}
              state={part.state}
              onAllow={() => onAnswer(part.id, true)}
              onDeny={() => onAnswer(part.id, false)}
            >
              {part.output}
            </ChatTool>
          );
        }
        return <p key={at}>{part.text}</p>;
      })}
    </>
  );
}
```

文字到达期间，给外面的 `ChatMessage` 加上 `streaming`。这样屏幕阅读器会在回复结束时一次读到完整的回复。

<!-- translated from: ff4c94987f23 -->
