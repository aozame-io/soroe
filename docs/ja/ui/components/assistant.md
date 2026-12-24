# アシスタントとのチャット

アシスタントとのチャットで、メッセージのほかに見せるものです。考えたこと、使ったツールと先に聞いてから動かすツール、答えのもとになったページ、返答の下のボタンがあります。どれもアシスタントの [`ChatMessage`](./chat.md) の中に置きます。どの部品もモデルとはやり取りしません。どのサービスやライブラリを使っていても、モデルから届いたものをアプリが部品に渡します。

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

こういう画面のほかの所は、前からある部品で作ります。

- 答えそのものは [`Markdown`](../markdown.md) で描く。届いている間も描ける
- 返事を止めるボタン、ファイル、提案、届かなかったメッセージとやり直すボタンは [チャット](./chat.md) にある
- モデルは `Select` か `Menu` で選び、チャットの一覧は `NavList` で作る
- 返事を書き直すボタンは `IconButton` で作り、`actions` の `CopyButton` の横に置く

## アシスタントが考えたこと {#what-the-assistant-thought}

`ChatReasoning` は考えたことを 1 行の下に折りたたみます。`streaming` を付けると開いていて、行には `Thinking` と出ます。届き終わると閉じます。ただし、使う人が自分で開け閉めしたあとは、そのままにします。かかった時間は `label` で伝えます。

<!-- props: ChatReasoning -->

## ツール {#tools}

`ChatTool` はアシスタントが書くほかにすることの 1 つです。検索や計算、ほかのサービスの呼び出しがこれに当たります。`name` には何をするかを言葉で書き、`detail` には何を渡して呼んだかを書きます。`state` は次の 5 つのどれかです。

- `running` は動いている途中
- `waiting` は使う人が許可してから動く
- `done` は終わった状態。何も渡さないとこれになる
- `failed` は失敗
- `denied` は使う人が許可しなかったので動かなかった

渡したものと返ってきたものは children に入れます。ツールを押すまでは折りたたまれています。

### 先に聞く {#asking-first}

`waiting` のツールに `onAllow` と `onDeny` を渡すと、`question` の下にボタンが 2 つ出ます。部品は何も動かさず、答えも持ちません。アプリがモデルに答えを伝え、次の `state` を決めます。元に戻せないこと、ほかの人に何かを送ること、お金がかかることは、動かす前に聞いてください。

答えるとボタンが消えるので、フォーカスはツールに移ります。`ChatMessages` の中では、ツールの名前と待っていることが、返事の終わりではなく聞いた時点で読み上げソフトに伝わります。そのあとツールがどうなったかも伝わります。

<!-- props: ChatTool -->

## 出典 {#sources}

`ChatSources` は答えのもとになったページを並べます。順番は、答えの中で使う番号の順です。モデルはどんなアドレスでも書けます。リンクになるのはウェブ（`https:`、`http:`）かそのサイト自身のアドレスだけで、ほかは文字として出ます。`newTab` を付けると会話を開いたままにできます。

<!-- props: ChatSources -->

## 返答の下 {#below-a-reply}

`ChatBranch` は 1 つのメッセージの版を行き来します。版は、使う人がもう一度頼んで書かれた返答や、書き直した質問です。版はアプリが持ち、`index` の版を見せます。版が 1 つなら何も描きません。`ChatFeedback` は良い返答と良くない返答の 2 つのボタンです。選んだほうをもう一度押すと取り消せます。

<!-- props: ChatBranch ChatFeedback -->

## 質問を書き直す {#changing-a-question}

`ChatEdit` は使う人のメッセージを書き直す間、そのメッセージの場所に置きます。フォーカスは入力欄から始まります。Ctrl か ⌘ を押しながら Enter で送り、Escape で元のままにします。`onSave` では、たいていアプリがそのメッセージよりあとを消して、モデルにもう一度聞きます。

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

## モデルから届くものを部品にする {#from-what-a-model-sends}

返事の中身の呼び名はサービスごとに違いますが、届く種類はたいてい同じ数種類です。アプリではそれを一覧で持ち、種類ごとの部品で描きます。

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

文字が届いている間は、まわりの `ChatMessage` に `streaming` を付けます。読み上げソフトには、返事の全体が終わったときに 1 回だけ伝わります。

<!-- translated from: ff4c94987f23 -->
