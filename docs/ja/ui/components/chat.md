# チャット

アシスタントやほかの人との会話です。メッセージの一覧と、次のメッセージを書く入力欄でできています。部品は会話を描くだけで、どこにも送りません。メッセージはアプリが持ち、`onSend` でサーバーやモデルとやり取りして、できたメッセージを部品に渡します。リアクション、返信、既読など、人どうしのやり取りに要るものは[メッセージのやり取り](./messaging.md)にあります。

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

`Chat` は枠で、高さが要ります。ウィンドウの高さ、`Drawer` の高さ、決まった高さのどれかにします。その中で `ChatMessages` がスクロールし、`ChatInput` は下に残ります。

<!-- props: Chat ChatMessages -->

## メッセージ {#messages}

`ChatMessage` には書いた人の `name` を渡します。読み上げソフトは文字の前に名前を読みます。3 人以上が書く会話では `named` を付けると、メッセージの上に名前が出ます。`mine` を付けると、画面の前の人のメッセージとして反対側に出ます。`plain` は吹き出しを外します。見出しや箇条書きやコードのある長い答えに使います。

メッセージの中身は children に書きます。ただの文字は改行がそのまま出ます。Markdown は、アプリが好きなライブラリで描いて、その結果を入れます。[`Markdown`](../markdown.md) を使うと、[コードに色を付ける](../code.md#markdown)こともできます。

メッセージの下のボタンは `actions` に入れます。`IconButton` と `CopyButton` を使ってください。一緒に届いたファイルは `ChatAttachment` にして `attachments` に入れます。

<!-- props: ChatMessage -->

## 少しずつ届く返事 {#a-reply-that-comes-in-piece-by-piece}

返事が書かれている間は、そのメッセージに `streaming` を付け、文字が届くたびに children を変えます。同じ間、`ChatInput` には `busy` と `onStop` を渡します。ボタンが返事を止めるボタンになります。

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

- 文字が増えていく間、一覧は最後を見せ続けます。読む人が上にスクロールすると動かなくなり、最新のメッセージに戻るボタンが出ます
- 読み上げソフトには、返事が始まったことと、`streaming` が終わったときの返事の全体が 1 回ずつ伝わります。届くたびには読みません
- 一覧を最初に描いたときにあったメッセージと、自分のメッセージは読みません

## メッセージの状態 {#states-of-a-message}

- `busy`: 自分のメッセージを送っている途中です。少し時間がかかったときだけ、メッセージの下に送信中と出ます
- `error`: うまくいかなかったことと、次にすることを書きます。`onRetry` があると、横にやり直すボタンが出ます

古いメッセージを読み込んでいる間は、`ChatMessages` に `loading` を渡します。読み込めなかったときは `error` と `onRetry` を渡します。どちらも
ほかのメッセージの上に出ます。あとから届いた古いメッセージは、新しいメッセージのようには読み上げられません。古いメッセージを読み込むボタンは、
最初の子として入れます。

## 入力欄 {#the-field}

`ChatInput` は文字に合わせて 12 行まで伸びます。

- Enter で送り、Shift+Enter で改行します。`sendOn="mod-enter"` にすると、Enter で改行し、Ctrl+Enter（Mac では ⌘）で送ります。長い文章に向きます
- 日本語、中国語、韓国語の変換を確定する Enter では送りません
- キーボードの付いていないスマートフォンやタブレットでは Enter はいつも改行で、ボタンで送ります
- `onSend` には前後の空白を除いた文字が渡され、欄は空になります。空の文字は送りません
- `value` と `onChange` を渡すと、文字をアプリが持ちます。下書きを保存するときや、提案から欄に入れるときに使います

スマートフォンでは、キーボードが画面の半分を占めます。

- 欄の文字は 16px より小さくなりません。iPhone はそれより小さい文字の欄にズームするためです
- `Chat` の高さは `vh` ではなく `dvh` で書きます。ブラウザーのバーが始まる所で終わります
- Android の Chrome と Firefox は、viewport に `interactive-widget=resizes-content` と書いてあると、キーボードが開いている間ページを小さくします。入力欄はキーボードのすぐ上に残ります。iPhone の Safari は代わりにページを上へ動かします。どちらでも、一覧は高さが変わっても最後を見せ続けます

<!-- props: ChatInput -->

## ファイル {#files}

`onFiles` を渡すと、欄にファイルのボタンが出て、貼り付けたファイルとドロップしたファイルも受け取ります。ファイルはアプリが持ち、好きな所へアップロードし、メッセージを送るまで `attachments` で見せます。`attachments` があるときは文字の無いメッセージも送れます。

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

マイクなどのほかのボタンは `tools` に入れます。

ファイルを送っている間は `ChatAttachment` に `busy` を渡します。どこまで送れたかが分かるときは、`progress` に 0 から 1 までの数を渡します。
`error` には送れなかった理由を書きます。`onRetry` を渡すと、やり直すボタンが出ます。

<!-- props: ChatAttachment -->

## 提案 {#suggestions}

`ChatSuggestions` は、言えることをボタンで見せます。会話の始めや、答えのあとに使います。`onChoose` には押されたものが渡されます。そのまま送るか、`value` で欄に入れます。

<!-- props: ChatSuggestions -->

<!-- translated from: 038f6932a16e -->
