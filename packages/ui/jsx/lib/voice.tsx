/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { MicIcon, MicOffIcon } from '#icons';
import { useEffect, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { ToggleButton } from '../toggle';
import { useWords } from './context';
import type { Words } from './words';

import s from './voice.module.css';

/**
 * Where a conversation by voice is. `listening`: the person may speak. `thinking`: the answer is
 * being made. `speaking`: the answer is heard.
 */
export type VoiceState = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking';

const stateWords = (words: Words): Record<VoiceState, string> => ({
  idle: '',
  connecting: words.voiceConnecting,
  listening: words.voiceListening,
  thinking: words.voiceThinking,
  speaking: words.voiceSpeaking,
});

/** Whether the person asked the system for less motion. Known only in the browser, after the first drawing. */
function useStill(): boolean {
  const [isStill, setIsStill] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return undefined;
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const read = (): void => setIsStill(query.matches);
    read();
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);
  return isStill;
}

/** A level as a number between 0 and 1, whatever was given. */
const within = (level: number): number =>
  Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;

export type VoiceOrbProps = {
  state: VoiceState;
  /** How loud the voice is now, from 0 to 1: the ring around it grows with it. */
  level?: number;
  /** What it shows, for screen readers. Without it, it is only decoration beside a text that says the same. */
  label?: string;
};

/**
 * A voice as a shape: a ring that grows with the voice of whoever is heard, around a middle that
 * says who has the turn. It only shows. For those who asked for less motion the ring gets stronger
 * in place of larger.
 */
export function VoiceOrb({ state, level = 0, label }: VoiceOrbProps) {
  const isStill = useStill();
  const loud = within(level);
  // Short numbers: a level comes with many digits
  const halo = isStill
    ? { opacity: String(Math.round((0.3 + loud * 0.7) * 100) / 100) }
    : { transform: `scale(${String(Math.round((1 + loud * 0.5) * 100) / 100)})` };
  return (
    <span
      className={cx(s['orb'], s[`is-${state}`])}
      {...(label === undefined ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': label })}
    >
      <span className={s['halo']} style={halo} />
      <span className={s['core']} />
    </span>
  );
}

export type VoiceCallProps = Omit<LookProps, 'accent'> & {
  /** What the conversation is, for screen readers: `Conversation with Soroe`. */
  label: string;
  state: VoiceState;
  /** How loud the voice that is heard now is, from 0 to 1: the person's while listening, the answer's while speaking. */
  level?: number;
  /** Other words for the state: `Soroe is speaking`. */
  stateLabel?: string;
  /** What is being said, as text: the words of the person, or of the answer. */
  caption?: ReactNode;
  /** The microphone is muted. With `onMuteChange`, a button changes it. */
  muted?: boolean;
  onMuteChange?: (muted: boolean) => void;
  /** Starts the conversation: the button that shows while the state is `idle`. */
  onStart?: () => void;
  /** Ends the conversation: the button that shows while it goes on. */
  onEnd?: () => void;
  /** The text of the button that starts: `Start talking`. */
  startLabel?: string;
  /** The text of the button that ends: `End`. */
  endLabel?: string;
  /** What went wrong, and what to do about it. */
  error?: ReactNode;
  /** More buttons beside mute and end. */
  actions?: ReactNode;
  /** What goes below: the conversation so far as `ChatMessages`. */
  children?: ReactNode;
};

/**
 * A conversation by voice: who has the turn, a shape that moves with the voice, what is being said
 * as text, and the buttons to mute and to end. It only shows: the app opens the microphone, sends
 * the sound where it wants and plays the answer.
 */
export function VoiceCall({
  label,
  state,
  level = 0,
  stateLabel,
  caption,
  muted = false,
  onMuteChange,
  onStart,
  onEnd,
  startLabel,
  endLabel,
  error,
  actions,
  children,
  ...look
}: VoiceCallProps) {
  const words = useWords();
  const isOn = state !== 'idle';
  // A muted microphone hears nothing, whatever the state says
  const isUnheard = muted && state === 'listening';
  const said = isUnheard ? words.voiceMuted : (stateLabel ?? stateWords(words)[state]);
  return (
    <div {...lookOf(s['call'], look)} role="group" aria-label={label}>
      <VoiceOrb state={state} level={isUnheard ? 0 : level} />
      <p className={s['state']} role="status">
        {said}
      </p>
      {caption === undefined ? null : <p className={s['caption']}>{caption}</p>}
      {error === undefined ? null : (
        <p className={s['error']} role="alert">
          {error}
        </p>
      )}
      <div className={s['buttons']}>
        {isOn && onMuteChange !== undefined ? (
          <ToggleButton pressed={muted} onChange={onMuteChange}>
            <Icon name={muted ? MicOffIcon : MicIcon} />
            {words.muteMic}
          </ToggleButton>
        ) : null}
        {isOn ? actions : null}
        {isOn && onEnd !== undefined ? (
          <Button tone="danger" onClick={onEnd}>
            {endLabel ?? words.voiceEnd}
          </Button>
        ) : null}
        {!isOn && onStart !== undefined ? (
          <Button tone="primary" onClick={onStart}>
            <Icon name={MicIcon} />
            {startLabel ?? words.voiceStart}
          </Button>
        ) : null}
      </div>
      {children}
    </div>
  );
}
