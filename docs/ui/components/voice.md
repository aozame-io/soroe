# Voice conversation

A conversation by voice with an assistant or with a person: who has the turn, a shape that moves
with the voice, what is being said as text, and the buttons to mute and to end. The components show
the conversation and send nothing anywhere. The app opens the microphone, sends the sound to its
server or its model, and plays the answer.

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

`state` says where the conversation is:

- `idle`: it has not started, or it is over. With `onStart`, a button starts it. Start from that
  press: browsers give the microphone, and let sound play, only then
- `connecting`: the microphone or the server is not there yet
- `listening`: the person may speak
- `thinking`: the answer is being made
- `speaking`: the answer is heard

While it goes on, `onMuteChange` gives a button that mutes the microphone, and `onEnd` one that ends
the conversation. More buttons go in `actions`.

<!-- props: VoiceCall -->

## What is heard, and what is read

- `level` is how loud the voice that has the turn is, from 0 to 1. The ring around the middle grows
  with it. For those who asked their system for less motion, the ring gets stronger in place of
  larger, and the middle does not pulse
- `listening` is an open ring and `speaking` a filled one, so that the two differ without color
- The state is text below the shape, and screen readers hear it when it changes. `stateLabel` gives
  other words: `Soroe is speaking`
- `caption` is what is being said, as text: for those who cannot hear it, and for a loud place.
  Screen readers do not read it by themselves, because the voice says the same at that moment
- Muted while listening, the state says `Muted` and the ring stays still
- `error` says what went wrong and what to do next, as an alert

What was said so far goes in as children, as the messages of a chat:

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

## The microphone and the level

`useMicrophone` keeps the microphone open for the conversation. It records nothing.

- `start` asks for the microphone; call it from a press. `stop` lets it go, and so does leaving
  the page
- `stream` is the sound while it is on: give it to the connection of the app (a WebRTC call, a
  recognizer), and to `useVoiceLevel`
- `setMuted(true)` keeps the microphone open and sends silence
- `error` is the reason when the microphone gives nothing: `denied`, `missing`, `busy`,
  `unsupported` or `failed`, the same words as in [Recorder](./recorder.md#when-the-microphone-gives-nothing)
- `constraints` asks more of the microphone: `{ echoCancellation: true, noiseSuppression: true }`

`useVoiceLevel(stream)` measures a stream twenty times a second. Use it for the microphone, and for
the voice of the answer: the stream of a call, or of an `<audio>` element through `captureStream()`.

To record a turn and send it as a file, in place of a stream, use `useRecorder` from
[Recorder](./recorder.md#your-own-recorder).

## The shape alone

`VoiceOrb` is the shape without the rest: beside a name in a list of people, or in a screen of your
own. Give it a `label` where no text beside it says the state.

```tsx file=src/Speaker.tsx
import { VoiceOrb, useVoiceLevel } from '@soroe/ui/react';

export default function Speaker({ name, voice }: { name: string; voice: MediaStream | undefined }) {
  const level = useVoiceLevel(voice);
  return <VoiceOrb state="speaking" level={level} label={`${name} is speaking`} />;
}
```

<!-- props: VoiceOrb -->
