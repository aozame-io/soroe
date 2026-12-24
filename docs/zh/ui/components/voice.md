# 语音对话

与助手或他人的语音对话：轮到谁、随声音变化的图形、正在说的内容的文字，以及静音和结束按钮。组件只显示对话，不会把任何东西发送到任何地方。打开麦克风、把声音发送到服务器或模型、播放回答，都由应用来做。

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

`state` 表示对话进行到哪里：

- `idle`：还没有开始，或已经结束。传入 `onStart` 后会显示开始按钮。请在按下这个按钮时开始：浏览器只在这时交出麦克风并允许播放声音
- `connecting`：麦克风或服务器还没有准备好
- `listening`：使用者可以说话
- `thinking`：正在生成回答
- `speaking`：正在播放回答

对话进行期间，传入 `onMuteChange` 会显示让麦克风静音的按钮，传入 `onEnd` 会显示结束对话的按钮。其他按钮放在 `actions` 里。

<!-- props: VoiceCall -->

## 听到的和读到的 {#what-is-heard-and-what-is-read}

- `level` 是轮到的一方的声音大小，从 0 到 1。声音越大，中心周围的环越大。对于在系统中要求减少动态效果的人，环会变深而不是变大，中心也不会闪动
- `listening` 是空心的环，`speaking` 是实心的圆，不靠颜色也能区分
- 状态以文字显示在图形下方，变化时屏幕阅读器会读出。`stateLabel` 可以换成别的文字：`Soroe is speaking`
- `caption` 是正在说的内容的文字：给听不到的人，以及身处嘈杂环境的人看。屏幕阅读器不会自动读出它，因为此时声音正在说同样的内容
- 聆听时静音，状态会显示 `Muted`，环保持不动
- `error` 说明出了什么问题以及接下来该做什么，作为警告显示

到目前为止说过的内容，作为聊天消息放在 children 里：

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

## 麦克风和音量 {#the-microphone-and-the-level}

`useMicrophone` 在对话期间保持麦克风打开。它不录音。

- `start` 请求麦克风，请在按下按钮时调用。`stop` 释放麦克风，离开页面时也会释放
- `stream` 是麦克风打开期间的声音：交给应用的连接（WebRTC 通话、语音识别），以及 `useVoiceLevel`
- `setMuted(true)` 会让麦克风保持打开并发送静音
- `error` 是麦克风无法使用的原因：`denied`、`missing`、`busy`、`unsupported` 或 `failed`，与[录音](./recorder.md#when-the-microphone-gives-nothing)中的词相同
- `constraints` 可以对麦克风提出更多要求：`{ echoCancellation: true, noiseSuppression: true }`

`useVoiceLevel(stream)` 每秒测量流二十次。可以用于麦克风，也可以用于回答的声音：通话的流，或通过 `captureStream()` 取得的 `<audio>` 元素的流。

如果不用流，而是把一次发言录下来作为文件发送，请使用[录音](./recorder.md#your-own-recorder)中的 `useRecorder`。

## 只用图形 {#the-shape-alone}

`VoiceOrb` 是单独的图形：放在人员列表中名字的旁边，或用在你自己的界面里。旁边没有文字说明状态时，请加上 `label`。

```tsx file=src/Speaker.tsx
import { VoiceOrb, useVoiceLevel } from '@soroe/ui/react';

export default function Speaker({ name, voice }: { name: string; voice: MediaStream | undefined }) {
  const level = useVoiceLevel(voice);
  return <VoiceOrb state="speaking" level={level} label={`${name} is speaking`} />;
}
```

<!-- props: VoiceOrb -->

<!-- translated from: b90376780e6c -->
