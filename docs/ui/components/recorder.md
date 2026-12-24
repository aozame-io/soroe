# Recorder

Records from the microphone: a voice message, a note, an answer read aloud. The components record
and show the sound, and send nothing anywhere. `onRecord` hands the recording to the app, which
uploads it, keeps it, or gives it to a speech recognizer.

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

- A press on the button starts. The browser asks for the microphone the first time, and the button
  waits for the answer
- While it records, the level and the time show. The round button stops, and the cross throws the
  recording away
- After that the recording can be heard, recorded again or deleted. `onDiscard` tells the app that
  what it got is no longer wanted
- With `maxSeconds` it stops by itself, and the limit shows beside the time
- Screen readers hear that it records, and how long the recording is when it ends. The focus goes
  to the button that takes the place of the one that was pressed

<!-- props: Recorder -->

## What the app gets

A `Recording` has:

- `blob`: the sound, as the browser wrote it
- `type` and `extension`: browsers do not write the same format. Chrome, Edge and Firefox write
  `audio/webm` or `audio/ogg` (Opus), and Safari on an iPhone writes `audio/mp4` (`m4a`). Send the
  type on with the file, and convert on the server when every listener needs the same format
- `seconds`: how long it is. The files of some browsers do not say so themselves
- `levels`: how loud it was, twenty times a second, each from 0 to 1. Keep them with the message
  to draw the same bars later without reading the file

The microphone is let go as soon as the recording ends, so that the sign of the browser goes off.
Browsers give the microphone only to pages on `https` (or `localhost`), and inside an `<iframe>`
only with `allow="microphone"`.

## When the microphone gives nothing

The reason shows below the button as an alert, with what to do next. `onError` gets it as one of
five words:

- `denied`: the person, or a setting, said no
- `missing`: there is no microphone
- `busy`: another app holds it, or the device failed
- `unsupported`: the browser cannot record on this page
- `failed`: anything else

A browser that was told no does not ask again, so the person has to change the setting. Where the
app knows the way, it says so in its own words with `errors`:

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

## The bars alone

`Waveform` draws levels as bars. Use it for a voice message that was sent, with the `levels` that
were kept. `progress` colors the part that has been played. The bars only show: put a button to
play beside them.

```tsx file=src/SentVoice.tsx
import { Waveform } from '@soroe/ui/react';

type Props = { levels: number[]; length: string; played: number };

export default function SentVoice({ levels, length, played }: Props) {
  return <Waveform label={`Voice message, ${length}`} levels={levels} progress={played} />;
}
```

<!-- props: Waveform -->

## Your own recorder

`useRecorder` is the same recording without anything drawn, for a button inside a `ChatInput` or a
screen of your own. It gives the `state` (`idle`, `asking`, `recording`), the `seconds`, the last
`levels`, the `error`, and `start`, `stop` and `cancel`. Call `start` from a press: browsers give
the microphone only then.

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

- `onStream` gets the `MediaStream` when the recording starts: to send the sound on while it is
  spoken, or to give it to a recognizer
- `capture` puts another source in place of the microphone: a test, or a recorder of your own that
  writes another format
