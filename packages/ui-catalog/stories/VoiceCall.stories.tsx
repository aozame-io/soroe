/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  ChatMessage,
  ChatMessages,
  Stack,
  VoiceCall,
  VoiceOrb,
  type VoiceCallProps,
  type VoiceState,
} from '@soroe/ui/preact';

import { useEffect, useRef, useState } from '#jsx';

import { inEnglish } from './language';
import { IDLE, playScript, type Scene } from './voiceScript';

import s from './layout.module.css';

/**
 * A conversation by voice with an assistant or a person: who has the turn, a shape that moves with
 * the voice, what is being said as text, and the buttons to mute and to end.
 *
 * - `state` says who has the turn: `listening` (the person may speak), `thinking` (the answer is
 *   being made), `speaking` (the answer is heard). `level` is how loud the voice that is heard is
 * - `caption` is what is being said, as text: for those who cannot hear it, and in a loud place
 * - The state is told to screen readers when it changes. The caption is not: the voice says it
 * - The component only shows. The app opens the microphone (`useMicrophone`), sends the sound to
 *   its server or its model, and plays the answer. `useVoiceLevel` measures a stream for `level`
 *
 * The stories hear and say nothing: a script moves the state.
 */
const meta: Meta<VoiceCallProps> = {
  title: 'Components/VoiceCall',
  component: VoiceCall,
  subcomponents: { VoiceOrb },
  args: { label: 'Conversation with Soroe', state: 'listening', level: 0.4 },
  argTypes: {
    state: {
      control: 'select',
      options: ['idle', 'connecting', 'listening', 'thinking', 'speaking'],
    },
    level: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
    onMuteChange: { control: false },
    onStart: { control: false },
    onEnd: { control: false },
    actions: { control: false },
    children: { control: false },
  },
};
export default meta;

/** The conversation of the script: it starts with a press, and ends with one. */
function Scripted(props: VoiceCallProps) {
  const [scene, setScene] = useState<Scene>(IDLE);
  const [isMuted, setIsMuted] = useState(false);
  const endRef = useRef<(() => void) | undefined>(undefined);
  const end = (): void => {
    endRef.current?.();
    endRef.current = undefined;
    setScene(IDLE);
    setIsMuted(false);
  };
  useEffect(() => () => endRef.current?.(), []);
  return (
    <VoiceCall
      {...props}
      state={scene.state}
      level={scene.level}
      caption={scene.caption}
      muted={isMuted}
      onMuteChange={setIsMuted}
      onStart={() => {
        endRef.current = playScript(setScene);
      }}
      onEnd={end}
    />
  );
}

export const Default: StoryObj<VoiceCallProps> = {
  render: (args) => <Scripted {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Start talking' }));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Listening'));
    // Muted, it says so in place of listening
    const mute = canvas.getByRole('button', { name: 'Mute' });
    await userEvent.click(mute);
    await expect(mute).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Muted'));
    await userEvent.click(canvas.getByRole('button', { name: 'End' }));
    await expect(canvas.getByRole('button', { name: 'Start talking' })).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent(/^$/u);
  }),
};

function WithTranscript(props: VoiceCallProps) {
  const [isMuted, setIsMuted] = useState(false);
  return (
    <VoiceCall {...props} muted={isMuted} onMuteChange={setIsMuted} onEnd={() => undefined}>
      <div className={s['chat']}>
        <ChatMessages label="What was said">
          <ChatMessage name="You" mine>
            What is the weather like tomorrow?
          </ChatMessage>
        </ChatMessages>
      </div>
    </VoiceCall>
  );
}

const STATES: readonly VoiceState[] = ['idle', 'connecting', 'listening', 'thinking', 'speaking'];

/**
 * `VoiceOrb` alone, in each state. `listening` is an open ring and `speaking` a filled one, so that
 * they differ without color. Give it a `label` where no text beside it says the state.
 */
export const States: StoryObj<VoiceCallProps> = {
  render: ({ level = 0 }) => (
    <Stack row gap="l">
      {STATES.map((state) => (
        <Stack key={state} gap="s" align="center">
          <VoiceOrb
            state={state}
            level={state === 'listening' || state === 'speaking' ? level : 0}
          />
          <code>{state}</code>
        </Stack>
      ))}
    </Stack>
  ),
};

/** What was said so far goes below, as the messages of a chat. The answer shows as a caption while it is heard. */
export const Transcript: StoryObj<VoiceCallProps> = {
  args: {
    state: 'speaking',
    level: 0.6,
    caption: 'Tomorrow is sunny, with a high of 12 degrees.',
    stateLabel: 'Soroe is speaking',
  },
  render: (args) => <WithTranscript {...args} />,
};

/** The microphone was not allowed: `error` says why, and the button starts again. */
export const Refused: StoryObj<VoiceCallProps> = {
  args: {
    state: 'idle',
    error:
      'The microphone is not allowed. Allow it for this site in the settings of the browser, then try again.',
  },
  render: (args) => <VoiceCall {...args} onStart={() => undefined} />,
};
