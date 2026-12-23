# 录音

用麦克风录音：语音消息、备忘、朗读的回答等。组件只负责录音并显示声音，不会把它发送到任何地方。`onRecord` 把录音交给应用，由应用上传、保存，或交给语音识别。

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

- 按下按钮开始。第一次使用时浏览器会询问是否允许使用麦克风，按钮会等待回答
- 录音期间会显示音量和时间。圆形按钮停止，叉号按钮丢弃录音
- 停止之后，可以试听、重录或删除。`onDiscard` 告诉应用：之前交给它的录音不再需要
- 传入 `maxSeconds` 后，到了这个秒数会自动停止，时间旁边会显示上限
- 屏幕阅读器会读出录音已经开始，以及结束时录音的长度。焦点会移到取代被按下按钮的那个按钮上

<!-- props: Recorder -->

## 应用得到什么 {#what-the-app-gets}

`Recording` 包含：

- `blob`：浏览器写出的声音
- `type` 和 `extension`：各浏览器写出的格式不同。Chrome、Edge 和 Firefox 写出 `audio/webm` 或 `audio/ogg`（Opus），iPhone 上的 Safari 写出 `audio/mp4`（`m4a`）。请把 type 和文件一起发送；如果所有听的人都需要同一种格式，请在服务器上转换
- `seconds`：长度。有些浏览器写出的文件本身不带长度
- `levels`：音量，每秒二十个，每个值从 0 到 1。和消息一起保存，以后不读文件也能画出同样的竖条

录音一结束就会释放麦克风，浏览器的录音标志随之消失。浏览器只把麦克风交给 `https`（或 `localhost`）的页面；在 `<iframe>` 里还需要 `allow="microphone"`。

## 麦克风无法使用时 {#when-the-microphone-gives-nothing}

原因和接下来该做什么，会作为警告显示在按钮下方。`onError` 会收到下面五个词之一：

- `denied`：使用者或某项设置拒绝了
- `missing`：没有麦克风
- `busy`：别的应用正在占用，或设备出了问题
- `unsupported`：浏览器无法在这个页面录音
- `failed`：其他情况

被拒绝过的浏览器不会再次询问，需要使用者自己更改设置。如果应用知道设置在哪里，可以用 `errors` 传入自己的文字来说明：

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

## 只用竖条 {#the-bars-alone}

`Waveform` 把音量画成竖条。用保存下来的 `levels` 显示已经发送的语音消息。`progress` 会给已播放的部分着色。竖条只用于显示：请在旁边放一个播放按钮。

```tsx file=src/SentVoice.tsx
import { Waveform } from '@soroe/ui/react';

type Props = { levels: number[]; length: string; played: number };

export default function SentVoice({ levels, length, played }: Props) {
  return <Waveform label={`Voice message, ${length}`} levels={levels} progress={played} />;
}
```

<!-- props: Waveform -->

## 自己绘制的录音 {#your-own-recorder}

`useRecorder` 是同样的录音，但什么都不画，用于 `ChatInput` 里的按钮或你自己的界面。它返回 `state`（`idle`、`asking`、`recording`）、`seconds`、最近的 `levels`、`error`，以及 `start`、`stop` 和 `cancel`。请在按下按钮时调用 `start`：浏览器只在这时交出麦克风。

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

- `onStream` 在录音开始时收到 `MediaStream`：用于边说边把声音发送出去，或交给语音识别
- `capture` 用别的来源代替麦克风：用于测试，或你自己的、写出其他格式的录音

<!-- translated from: 7f51bc45e277 -->
