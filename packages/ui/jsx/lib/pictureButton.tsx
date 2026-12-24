/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CopyIcon, DownloadIcon } from '#icons';
import { useRef, useState } from '#jsx';

import {
  pictureOf,
  savePicture,
  type PictureFormat,
  type PictureOptions,
  type Skipped,
} from '../../picture/index';
import { Button } from '../button';
import { Icon } from '../icon';
import { MenuItem } from '../menu';
import { copyErrorOf, writeClipboard } from './clipboard';
import { useWords } from './context';
import { Menu } from './menuButton';
import type { Words } from './words';

import s from './device.module.css';

export type PictureAction = PictureFormat | 'copy';

export type PictureButtonProps = Pick<PictureOptions, 'background' | 'margin' | 'scale'> & {
  /** The element that the picture is of: a CSS selector, or a function that finds it. This button is never in the picture. */
  target: string | (() => Element | null);
  /** The name of the file, without its ending. */
  name?: string;
  /** What it offers, in this order: formats to save, and `copy`. With one, the button does it at once; with more, it opens a menu. */
  actions?: readonly PictureAction[];
  /** Else `Save as a picture`. */
  label?: string;
  /** Told when the file is saved, or the picture is on the clipboard. */
  onDone?: (action: PictureAction) => void;
  /** Told why there is no picture. The words are shown here already. */
  onError?: (error: unknown) => void;
};

type Live =
  | { state: 'idle' | 'making' }
  | { state: 'done'; action: PictureAction; skipped: readonly Skipped[] }
  | { state: 'failed'; why: string };

const ACTIONS = ['png', 'svg', 'copy'] as const;

function doneWords(words: Words, live: Live): string | null {
  if (live.state === 'making') return words.pictureMaking;
  if (live.state !== 'done') return null;
  if (live.action === 'copy') return words.copied;
  if (live.skipped.length === 0) return words.pictureSaved;
  return words.pictureLeftOut(live.skipped.map((name) => words.pictureSkipped[name] ?? name));
}

function failWords(words: Words, action: PictureAction, error: unknown): string {
  if (action !== 'copy') return words.pictureFailed;
  const why = copyErrorOf(error);
  if (why === 'failed') return words.pictureFailed;
  return why === 'denied' ? words.copyDenied : words.copyUnsupported;
}

/**
 * Saves a part of the page as a picture, or copies it: a chart for a report, a card to share. The
 * picture is made in the browser, and nothing is sent.
 */
export function PictureButton(props: PictureButtonProps) {
  const { target, name = 'picture', actions = ACTIONS, label, onDone, onError, ...look } = props;
  const words = useWords();
  const [live, setLive] = useState<Live>({ state: 'idle' });
  const isBusyRef = useRef(false);

  const make = async (action: PictureAction): Promise<readonly Skipped[]> => {
    const element = typeof target === 'string' ? document.querySelector(target) : target();
    if (element === null) throw new Error('There is no such element on the page');
    if (action !== 'copy') return savePicture(element, name, { ...look, format: action });
    // The browser takes a picture that is still being made only if the press is not over yet
    await writeClipboard({
      image: async () => {
        const { blob } = await pictureOf(element, look);
        return blob;
      },
    });
    return [];
  };
  const run = async (action: PictureAction): Promise<void> => {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setLive({ state: 'making' });
    try {
      const skipped = await make(action);
      setLive({ state: 'done', action, skipped });
      onDone?.(action);
    } catch (error) {
      setLive({ state: 'failed', why: failWords(words, action, error) });
      onError?.(error);
    } finally {
      isBusyRef.current = false;
    }
  };

  const [only, ...more] = actions;
  const isMenu = more.length > 0;
  return (
    <span className={s['device']} data-soroe-no-picture="">
      {isMenu ? (
        <Menu key="menu" label={label ?? words.savePicture}>
          {actions.map((action) => (
            <MenuItem
              key={action}
              title={words.pictureAs[action]}
              icon={action === 'copy' ? <CopyIcon /> : <DownloadIcon />}
              onClick={() => void run(action)}
            />
          ))}
        </Menu>
      ) : null}
      {isMenu || only === undefined ? null : (
        <Button key="button" busy={live.state === 'making'} onClick={() => void run(only)}>
          <Icon name={only === 'copy' ? CopyIcon : DownloadIcon} />
          {label ?? words.pictureAs[only]}
        </Button>
      )}
      <span key="said" className={s['said']} role="status">
        {doneWords(words, live)}
      </span>
      {live.state === 'failed' ? (
        <span key="error" className={s['error']} role="alert">
          {live.why}
        </span>
      ) : null}
    </span>
  );
}
