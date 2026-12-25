/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** What `PhotoCamera` and `CodeScanner` share: the box with the picture, the row below it, and the reason when there is none. */
import { CameraIcon, SyncIcon, ZapIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { Button, IconButton } from '../button';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import type { CameraState } from './useCamera';
import type { MainFocus } from './useMainFocus';

import s from './camera.module.css';

type CameraViewProps = LookProps & {
  camera: CameraState;
  rootRef: MainFocus['rootRef'];
  label: string;
  startLabel: string;
  onStart: () => void;
  /** The shape of the box. `picture`: as the camera has it, so that all of the photo shows. */
  shape: 'picture' | 'square';
  /** Over the picture: the frame for a code, or the photo that was taken. */
  over?: ReactNode;
  /** The buttons below it while the camera is on, before those for the light and the other camera. */
  children: ReactNode;
  /** A photo is being looked at: no light, no other camera. */
  still?: boolean;
  problem: ReactNode;
  said: string;
};

export function CameraView(props: CameraViewProps) {
  const { camera, rootRef, label, startLabel, onStart, shape, over, children } = props;
  const { still = false, problem, said, size, accent, className, style } = props;
  const words = useWords();
  const { attach, state, side, light, canFlip, setLight, flip } = camera;
  const isOn = state === 'on';
  const seen = shape === 'picture' ? camera.size : undefined;
  return (
    <div
      ref={rootRef}
      {...lookOf(s['camera'], { size, accent, className, style })}
      role="group"
      aria-label={label}
    >
      <div
        className={cx(s['view'], shape === 'square' && s['is-square'])}
        style={
          seen === undefined
            ? undefined
            : { aspectRatio: `${String(seen.width)} / ${String(seen.height)}` }
        }
      >
        <video
          ref={attach}
          className={cx(s['seen'], isOn && s['is-on'], side === 'front' && s['is-mirror'])}
          aria-label={label}
          aria-hidden={isOn && !still ? undefined : 'true'}
          playsInline
          muted
        />
        {isOn ? (
          over
        ) : (
          <div className={s['start']}>
            <Button data-main="" busy={state === 'asking'} onClick={onStart}>
              <Icon name={CameraIcon} />
              {startLabel}
            </Button>
          </div>
        )}
      </div>
      {isOn ? (
        <div className={s['row']}>
          {children}
          {still || light === undefined ? null : (
            <IconButton
              icon={<ZapIcon />}
              label={words.cameraLight}
              aria-pressed={ariaBool(light)}
              className={cx(light && s['is-lit'])}
              onClick={() => setLight(!light)}
            />
          )}
          {still || !canFlip ? null : (
            <IconButton icon={<SyncIcon />} label={words.switchCamera} onClick={flip} />
          )}
        </div>
      ) : null}
      {problem === undefined ? null : (
        <p className={s['error']} role="alert">
          {problem}
        </p>
      )}
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
