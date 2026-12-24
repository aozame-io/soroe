/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Recorder, Waveform, type RecorderProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';
import { LEVELS, refusedMic, standInMic } from './standInMic';

/**
 * Records from the microphone: a voice message, a note, an answer to read aloud.
 *
 * - A press starts, and the browser asks for the microphone the first time. While it records, the
 *   level and the time show. Stop ends it, the cross throws it away
 * - What was recorded can be heard, recorded again or deleted
 * - `onRecord` hands the recording to the app: the `blob`, its `type` and `extension` (an iPhone
 *   writes `m4a`, most others `webm`), the `seconds` and the `levels`. Nothing is sent anywhere
 * - When the microphone gives nothing, the reason shows with what to do next
 *
 * The stories record no real sound: a stand-in gives levels in place of the microphone.
 */
const meta: Meta<RecorderProps> = {
  title: 'Components/Recorder',
  component: Recorder,
  subcomponents: { Waveform },
  args: { label: 'Voice message', capture: standInMic },
  argTypes: {
    onRecord: { control: false },
    onDiscard: { control: false },
    onError: { control: false },
    capture: { control: false },
    errors: { control: false },
  },
};
export default meta;

function Kept(props: RecorderProps) {
  const [told, setTold] = useState('');
  return (
    <div>
      <Recorder
        {...props}
        onRecord={(recording) => setTold(`recording.${recording.extension}`)}
        onDiscard={() => setTold('')}
      />
      <p>{told}</p>
    </div>
  );
}

export const Default: StoryObj<RecorderProps> = {
  render: (args) => <Kept {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Record' }));
    const stop = await canvas.findByRole('button', { name: 'Stop' });
    await waitFor(() => expect(stop).toHaveFocus());
    await expect(canvas.getByRole('status')).toHaveTextContent('Recording');
    await userEvent.click(stop);
    // What was recorded is handed to the app, and can be heard
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Play' })).toHaveFocus());
    await expect(canvas.getByText('recording.wav')).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent(/^Recorded, 0:0\d$/u);
    await userEvent.click(canvas.getByRole('button', { name: 'Delete the recording' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Record' })).toHaveFocus());
  }),
};

/** With `maxSeconds` it stops by itself, and the time shows how much is left to go. */
export const Limited: StoryObj<RecorderProps> = {
  args: { maxSeconds: 60 },
  render: (args) => <Kept {...args} />,
};

/** The microphone was not allowed. The reason is an alert, with what to do next. Other words go in `errors`. */
export const Refused: StoryObj<RecorderProps> = {
  args: { capture: refusedMic },
  render: (args) => <Kept {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Record' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The microphone is not allowed.',
    );
    await expect(canvas.getByRole('button', { name: 'Record' })).toBeEnabled();
  }),
};

/**
 * `Waveform` alone shows how loud a sound is over time. `progress` colors the part that has been
 * played. A button beside it plays: the bars themselves cannot be pressed.
 */
export const Bars: StoryObj<RecorderProps> = {
  render: () => <Waveform label="Voice message, 0:12" levels={LEVELS} progress={0.4} />,
};
