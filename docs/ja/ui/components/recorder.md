# 録音

マイクから録音します。ボイスメッセージ、メモ、読み上げる答えなどに使います。部品は音を録音して見せるだけで、どこにも送りません。録音は `onRecord` でアプリに渡ります。アプリはそれをアップロードするか、持っておくか、音声認識に渡します。

```tsx file=src/VoiceMessage.tsx
import { Recorder, type Recording } from '@soroe/ui/react';

export default function VoiceMessage() {
  const upload = async (recording: Recording) => {
    const form = new FormData();
    // An iPhone writes m4a, most other browsers webm: the name says which
    form.append('voice', recording.blob, `voice.${recording.extension}`);
    await fetch('/messages', { method: 'POST', body: form });
  };
  return <Recorder label="Voice message" onRecord={(recording) => void upload(recording)} />;
}
```

- ボタンを押すと始まります。初めてのときはブラウザーがマイクを使ってよいかを尋ね、ボタンは答えを待ちます
- 録音している間は、音の大きさと時間が出ます。丸いボタンで止まり、×のボタンで録音を捨てます
- 止めたあとは録音を聞く、録音し直す、消すのどれかができます。`onDiscard` は、渡した録音がもう要らないことをアプリに知らせます
- `maxSeconds` を渡すとその秒数でひとりでに止まり、時間の横に上限が出ます
- 読み上げソフトには、録音が始まったことと、終わったときの長さが伝わります。フォーカスは押したボタンの場所に出たボタンへ移ります

<!-- props: Recorder -->

## アプリに渡るもの {#what-the-app-gets}

`Recording` の中身は次のとおりです。

- `blob`: ブラウザーが書き出したままの音
- `type` と `extension`: 書き出す形式はブラウザーで違います。Chrome、Edge、Firefox は `audio/webm` か `audio/ogg`（Opus）、iPhone の Safari は `audio/mp4`（`m4a`）です。ファイルと一緒に type も送り、聞く人の全員に同じ形式が要るときはサーバーで変換します
- `seconds`: 長さ。ブラウザーによっては、ファイルそのものに長さが書いてありません
- `levels`: 音の大きさ。1 秒に 20 個で、それぞれ 0 から 1 です。メッセージと一緒に持っておくと、あとでファイルを読まずに同じ棒を描けます

録音が終わるとすぐにマイクを放すので、ブラウザーの録音中の印も消えます。ブラウザーがマイクを渡すのは `https`（か `localhost`）のページだけです。`<iframe>` の中では `allow="microphone"` も要ります。

## マイクが使えなかったとき {#when-the-microphone-gives-nothing}

理由と次にすることが、ボタンの下にアラートで出ます。`onError` には、理由が次の 5 つの語のどれかで渡ります。

- `denied`: 使う人か設定が断った
- `missing`: マイクが無い
- `busy`: ほかのアプリが使っているか、機器がうまく動かなかった
- `unsupported`: このページではブラウザーが録音できない
- `failed`: それ以外

一度断られたブラウザーはもう尋ねないので、使う人が設定を変える必要があります。アプリが設定の場所を知っているなら、`errors` に自分の文を渡して案内します。

```tsx file=src/WithOwnWords.tsx
import { Recorder } from '@soroe/ui/react';

export default function WithOwnWords({ onVoice }: { onVoice: (voice: Blob) => void }) {
  return (
    <Recorder
      label="Voice message"
      maxSeconds={120}
      errors={{ denied: 'Allow the microphone for Acme in Settings > Privacy, then press Record.' }}
      onRecord={(recording) => onVoice(recording.blob)}
    />
  );
}
```

## 棒だけを使う {#the-bars-alone}

`Waveform` は音の大きさを棒で描きます。送ったあとのボイスメッセージを、持っておいた `levels` で見せるときに使います。`progress` を渡すと、再生した所までに色が付きます。棒は見せるだけなので、再生のボタンは横に置きます。

```tsx file=src/SentVoice.tsx
import { Waveform } from '@soroe/ui/react';

type Props = { levels: number[]; length: string; played: number };

export default function SentVoice({ levels, length, played }: Props) {
  return <Waveform label={`Voice message, ${length}`} levels={levels} progress={played} />;
}
```

<!-- props: Waveform -->

## 自分で描く録音 {#your-own-recorder}

`useRecorder` は、何も描かない同じ録音です。`ChatInput` の中のボタンや、自分で作る画面に使います。`state`（`idle`、`asking`、`recording`）、`seconds`、直近の `levels`、`error` と、`start`、`stop`、`cancel` を返します。`start` はボタンを押した中で呼びます。ブラウザーがマイクを渡すのはそのときだけです。

```tsx file=src/HoldToTalk.tsx
import { Button, useRecorder } from '@soroe/ui/react';

export default function HoldToTalk({ onVoice }: { onVoice: (voice: Blob) => void }) {
  const mic = useRecorder({ onRecord: (recording) => onVoice(recording.blob) });
  return mic.state === 'recording' ? (
    <Button onClick={mic.stop}>Send {Math.floor(mic.seconds)} s</Button>
  ) : (
    <Button busy={mic.state === 'asking'} onClick={mic.start}>
      Talk
    </Button>
  );
}
```

- `onStream` には、録音が始まったときに `MediaStream` が渡ります。話している間に音を送るときや、音声認識に渡すときに使います
- `capture` を渡すと、マイクの代わりに別のものから録音します。テストや、別の形式で書き出す自分の録音に使います

<!-- translated from: 7f51bc45e277 -->
