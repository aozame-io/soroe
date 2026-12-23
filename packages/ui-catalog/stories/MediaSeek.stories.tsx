/** @jsxImportSource #jsx */
import { PauseIcon, PlayIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import {
  IconButton,
  MediaSeek,
  MediaVolume,
  Stack,
  useMedia,
  type MediaSeekProps,
} from '@soroe/ui/preact';

import { useRef, useState } from '#jsx';

import { inEnglish } from './language';
import { sampleSound } from './sampleSound';

/**
 * The line of a player: where a sound or a video is, and a way to move it. `MediaVolume` is its
 * volume. Both take the values of `useMedia`, which listens to an `<audio>` or a `<video>` of the app.
 *
 * - Dragging moves only the line and the time beside it. `onTimeChange` is called once, when it is
 *   let go, so the sound does not stutter on the way
 * - An arrow key moves it by `step` seconds (5). Home and End go to the ends
 * - A screen reader hears the time in words: "1 minute, 5 seconds of 3 minutes, 20 seconds"
 * - Until the length is known the line cannot be moved, and the times are `-:--`
 * - `buffered` draws how far the file is loaded
 */
const meta: Meta<MediaSeekProps> = {
  title: 'Components/MediaSeek',
  component: MediaSeek,
  subcomponents: { MediaVolume },
  args: { time: 65, duration: 200, buffered: 120, step: 5, times: 'total', disabled: false },
  argTypes: {
    times: { options: ['total', 'remaining', 'none'], control: 'inline-radio' },
    size: { options: ['s', 'm', 'l'], control: 'inline-radio' },
  },
};
export default meta;

function Moved({ time: first, onTimeChange, ...props }: MediaSeekProps) {
  const [time, setTime] = useState(first);
  return (
    <MediaSeek
      {...props}
      time={time}
      onTimeChange={(next) => {
        setTime(next);
        onTimeChange(next);
      }}
    />
  );
}

/** What dragging does, which the tests cannot do: `input` on the way, `change` when it is let go. */
function drag(slider: HTMLElement, value: string, letGo: boolean): void {
  if (slider instanceof HTMLInputElement) slider.value = value;
  slider.dispatchEvent(new Event(letGo ? 'change' : 'input', { bubbles: true }));
}

export const Default: StoryObj<MediaSeekProps> = {
  args: { onTimeChange: fn() },
  render: (args) => <Moved {...args} />,
  play: inEnglish(async ({ canvas, canvasElement, userEvent, args }) => {
    const line = canvas.getByRole('slider', { name: 'Seek' });
    await expect(canvasElement).toHaveTextContent('1:05');
    await expect(canvasElement).toHaveTextContent('3:20');
    line.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(args.onTimeChange).toHaveBeenLastCalledWith(70);
    await expect(canvasElement).toHaveTextContent('1:10');
    drag(line, '100', false);
    await waitFor(() => expect(canvasElement).toHaveTextContent('1:40'));
    await expect(args.onTimeChange).toHaveBeenCalledTimes(1);
    drag(line, '100', true);
    await expect(args.onTimeChange).toHaveBeenLastCalledWith(100);
  }),
};

/** The right end counts down what is left, as music players do. */
export const Remaining: StoryObj<MediaSeekProps> = {
  args: { times: 'remaining', onTimeChange: fn() },
  render: (args) => <Moved {...args} />,
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent('-2:15');
  },
};

/** Before the length is known. It takes the same room, so nothing moves when the file is read. */
export const NotKnownYet: StoryObj<MediaSeekProps> = {
  args: { time: 0, duration: 0, buffered: 0, onTimeChange: fn() },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('slider', { name: 'Seek' })).toBeDisabled();
  }),
};

function Sound() {
  const [volume, setVolume] = useState(0.6);
  const [isMuted, setIsMuted] = useState(false);
  return (
    <MediaVolume
      volume={volume}
      muted={isMuted}
      onVolumeChange={(next) => {
        setVolume(next);
        setIsMuted(false);
      }}
      onMutedChange={setIsMuted}
    />
  );
}

/** Muted, the line is at 0. Turning the sound on again brings back the volume it had. */
export const Volume: StoryObj<MediaSeekProps> = {
  render: () => <Sound />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const line = canvas.getByRole('slider', { name: 'Volume' });
    await expect(line).toHaveValue('60');
    await userEvent.click(canvas.getByRole('button', { name: 'Mute' }));
    await expect(line).toHaveValue('0');
    await expect(canvas.getByRole('button', { name: 'Mute' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Mute' }));
    await expect(line).toHaveValue('60');
  }),
};

function Player() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const { state, controls } = useMedia(audioRef);
  return (
    <Stack row gap="m">
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- 言葉の無い曲なので、字幕にするものが無い */}
      <audio ref={audioRef} src={sampleSound()} preload="metadata" />
      <IconButton
        icon={state.playing ? <PauseIcon /> : <PlayIcon />}
        label={state.playing ? 'Pause' : 'Play'}
        onClick={controls.toggle}
      />
      <MediaSeek
        time={state.time}
        duration={state.duration}
        buffered={state.buffered}
        onTimeChange={controls.seek}
      />
      <MediaVolume
        volume={state.volume}
        muted={state.muted}
        onVolumeChange={controls.setVolume}
        onMutedChange={controls.setMuted}
      />
    </Stack>
  );
}

/**
 * With `useMedia`: the `<audio>` is the app's own, and the hook tells what it does. The tune is made
 * in the story.
 */
export const WithUseMedia: StoryObj<MediaSeekProps> = {
  render: () => <Player />,
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    const line = canvas.getByRole('slider', { name: 'Seek' });
    await waitFor(() => expect(line).toBeEnabled());
    await expect(canvasElement).toHaveTextContent('0:12');
    line.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvasElement).toHaveTextContent('0:05'));
  }),
};
