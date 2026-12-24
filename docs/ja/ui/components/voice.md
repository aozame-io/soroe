# 声での会話

アシスタントや人との、声での会話です。どちらの番か、声に合わせて動く形、話している内容の文字、ミュートと終了のボタンを見せます。部品は会話を見せるだけで、どこにも送りません。マイクを開く、音をサーバーやモデルに送る、答えを再生する、の 3 つはアプリがします。

```tsx file=src/TalkToAssistant.tsx
import { VoiceCall, useMicrophone, useVoiceLevel, type VoiceState } from '@soroe/ui/react';

type Props = {
  /** Where the conversation is: the app learns it from its server or its model. */
  state: VoiceState;
  /** The voice of the answer, as the app plays it. */
  answer: MediaStream | undefined;
  /** What is being said, as text. */
  caption: string | undefined;
  onStart: () => void;
  onEnd: () => void;
};

export default function TalkToAssistant({ state, answer, caption, onStart, onEnd }: Props) {
  const mic = useMicrophone();
  const mine = useVoiceLevel(mic.stream);
  const theirs = useVoiceLevel(answer);
  return (
    <VoiceCall
      label="Conversation with the assistant"
      state={mic.state === 'asking' ? 'connecting' : state}
      level={state === 'speaking' ? theirs : mine}
      caption={caption}
      muted={mic.muted}
      onMuteChange={mic.setMuted}
      onStart={() => {
        mic.start();
        onStart();
      }}
      onEnd={() => {
        mic.stop();
        onEnd();
      }}
    />
  );
}
```

`state` は会話が今どこにあるかを表します。

- `idle`: まだ始まっていないか、終わったあとです。`onStart` を渡すと、始めるボタンが出ます。会話はそのボタンを押した中で始めます。ブラウザーがマイクを渡し、音を鳴らせるのはそのときだけです
- `connecting`: マイクかサーバーがまだ用意できていません
- `listening`: 使う人が話せます
- `thinking`: 答えを作っています
- `speaking`: 答えが聞こえています

会話が続いている間は、`onMuteChange` を渡すとマイクをミュートするボタンが、`onEnd` を渡すと会話を終えるボタンが出ます。ほかのボタンは `actions` に渡します。

<!-- props: VoiceCall -->

## 聞こえるものと読めるもの {#what-is-heard-and-what-is-read}

- `level` は番が来ている側の声の大きさで、0 から 1 です。声が大きいほど、まん中のまわりの輪が大きくなります。動きを減らすようにシステムで設定している人には、輪が大きくなる代わりに濃くなり、まん中も点滅しません
- `listening` は輪、`speaking` は塗った丸なので、色が無くても見分けられます
- 状態は形の下に文字で出て、変わったときに読み上げソフトへ伝わります。`stateLabel` で別の文にできます。例: `Soroe is speaking`
- `caption` は話している内容の文字です。聞こえない人や、うるさい場所にいる人が読みます。読み上げソフトがひとりでに読むことはありません。そのとき声が同じことを話しているためです
- 聞いている間にミュートすると、状態は `Muted` になり、輪は動きません
- `error` にはうまくいかなかったことと次にすることを書きます。アラートとして出ます

ここまでに話した内容はチャットのメッセージとして children に渡します。

```tsx file=src/WithSoFar.tsx
import { ChatMessage, ChatMessages, VoiceCall, type VoiceState } from '@soroe/ui/react';

type Turn = { id: number; mine: boolean; text: string };
type Props = { state: VoiceState; level: number; turns: Turn[]; onEnd: () => void };

export default function WithSoFar({ state, level, turns, onEnd }: Props) {
  return (
    <VoiceCall label="Conversation with the assistant" state={state} level={level} onEnd={onEnd}>
      <ChatMessages label="What was said">
        {turns.map((turn) => (
          <ChatMessage key={turn.id} name={turn.mine ? 'You' : 'Assistant'} mine={turn.mine}>
            {turn.text}
          </ChatMessage>
        ))}
      </ChatMessages>
    </VoiceCall>
  );
}
```

## マイクと声の大きさ {#the-microphone-and-the-level}

`useMicrophone` は、会話の間マイクを開いたままにします。録音はしません。

- `start` はマイクを求めます。ボタンを押した中で呼びます。`stop` はマイクを放します。ページを離れたときも放します
- `stream` は、マイクが開いている間の音です。アプリの接続（WebRTC の通話や音声認識）と `useVoiceLevel` に渡します
- `setMuted(true)` にすると、マイクは開いたままで、無音を送ります
- `error` は、マイクが使えなかった理由です。`denied`、`missing`、`busy`、`unsupported`、`failed` のどれかで、[録音](./recorder.md#when-the-microphone-gives-nothing)と同じ語です
- `constraints` で、マイクへの注文を足せます。例: `{ echoCancellation: true, noiseSuppression: true }`

`useVoiceLevel(stream)` はストリームの大きさを 1 秒に 20 回測ります。マイクにも答えの声にも使えます。答えの声は通話のストリームか、`<audio>` 要素の `captureStream()` で渡します。

ストリームの代わりに、1 回の発言を録音してファイルで送るなら、[録音](./recorder.md#your-own-recorder)の `useRecorder` を使います。

## 形だけを使う {#the-shape-alone}

`VoiceOrb` は形だけの部品です。人の一覧で名前の横に置くときや、自分で作る画面に使います。横に状態を書いた文字が無い所では `label` を付けます。

```tsx file=src/Speaker.tsx
import { VoiceOrb, useVoiceLevel } from '@soroe/ui/react';

export default function Speaker({ name, voice }: { name: string; voice: MediaStream | undefined }) {
  const level = useVoiceLevel(voice);
  return <VoiceOrb state="speaking" level={level} label={`${name} is speaking`} />;
}
```

<!-- props: VoiceOrb -->

<!-- translated from: b90376780e6c -->
