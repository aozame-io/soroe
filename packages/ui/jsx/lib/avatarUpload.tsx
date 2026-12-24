/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CameraIcon, ImageIcon, TrashIcon } from '#icons';
import { useEffect, useId, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { Dialog, DialogActions } from '../dialog';
import { Icon } from '../icon';
import { accepts } from './accepts';
import { Avatar } from './avatar';
import { Camera, type Shutter } from './avatarCamera';
import { useLocale, useWords } from './context';
import type { PictureType } from './cropPicture';
import { ImageCrop } from './imageCrop';
import type { ImageDecode } from './imageDecode';
import { VisuallyHidden } from './layout';
import { pickFiles, type StopEvent } from './pickFiles';
import { useImageCrop } from './useImageCrop';

import s from './avatarUpload.module.css';

export type AvatarUploadProps = {
  /** Whose picture it is. Its first letters show while there is none. */
  name: string;
  /** The picture as it is kept now. */
  src?: string | undefined;
  /** With corners: a team, a project or a company, where a circle is a person. */
  square?: boolean;
  /** Gets the picture that was cut, to send it where the app keeps pictures. While its promise is not settled the button turns; when it rejects, the person is told and can press again. */
  onSave: (picture: Blob) => void | Promise<void>;
  /** With it there is a button that takes the picture away. It waits and fails as `onSave` does. */
  onRemove?: () => void | Promise<void>;
  /** The sides of the saved picture, in pixels. */
  size?: number;
  /** Its format, or several, the best first: a browser that cannot write one takes the next. */
  type?: PictureType | readonly PictureType[];
  /** From 0 to 1, for WebP and JPEG. */
  quality?: number;
  /** The files that can be chosen, as in HTML: `image/png,image/jpeg`. */
  accept?: string;
  /** The largest file that is taken, in bytes. Photos are made smaller in the browser, so few apps need it. */
  maxFileSize?: number;
  /** For a file the browser cannot show, such as HEIC: gets its address and gives the address or the bytes of a picture the browser can. It is asked only after the browser failed. */
  decode?: ImageDecode | undefined;
  /** A button that takes a photo with the camera of the device, where it has one. */
  camera?: boolean;
  /** A line below the buttons: `PNG, JPEG or WebP`. */
  hint?: ReactNode;
  disabled?: boolean;
};

type PickEvent = { currentTarget: unknown };

const TYPES: readonly PictureType[] = ['image/webp', 'image/jpeg'];
const MEGA = 1_000_000;

/** The picture to show: the one that was just saved, until the app gives the address it now has. */
type Shown = { over: string | undefined; address: string | undefined };

/**
 * Sets the picture of a person or a team: choose a file, drop it, paste it or take a photo, then
 * move, zoom and turn it in a frame and save. The file is read and cut in the browser. `onSave` gets
 * the new, small picture, without the place and the time a photo carries.
 */
export function AvatarUpload(props: AvatarUploadProps) {
  const { name, src, square = false, onSave, onRemove, size = 512, accept = 'image/*' } = props;
  const { camera = false, disabled = false, maxFileSize } = props;
  const words = useWords();
  const locale = useLocale(undefined);
  const id = useId();
  const [file, setFile] = useState<Blob | null>(null);
  const [step, setStep] = useState<'closed' | 'camera' | 'crop'>('closed');
  const [busy, setBusy] = useState<'save' | 'remove' | undefined>(undefined);
  /** Beside the buttons, and in the dialog. */
  const [problem, setProblem] = useState<string | undefined>(undefined);
  const [fault, setFault] = useState<string | undefined>(undefined);
  const [said, setSaid] = useState('');
  const [isOver, setIsOver] = useState(false);
  const [hasCamera, setHasCamera] = useState(false);
  const [shutter, setShutter] = useState<Shutter | undefined>(undefined);
  const [shown, setShown] = useState<Shown | undefined>(undefined);
  const crop = useImageCrop(file, { ratio: 1, decode: props.decode });

  // Only the browser knows, so not in what a server writes
  useEffect(() => {
    setHasCamera('mediaDevices' in navigator);
  }, []);
  // The picture that was made here is given back when it is no longer shown
  const made = shown?.address;
  useEffect(
    () => () => {
      if (made !== undefined) URL.revokeObjectURL(made);
    },
    [made],
  );

  // The app has it under its own address now
  useEffect(() => setShown(undefined), [src]);

  const dialog = (): HTMLDialogElement | null => {
    const el = document.querySelector(`[id="${id}"]`);
    return el instanceof HTMLDialogElement ? el : null;
  };
  const open = (next: 'camera' | 'crop'): void => {
    setStep(next);
    setFault(undefined);
    setProblem(undefined);
    const el = dialog();
    if (el !== null && !el.open) el.showModal();
  };
  const close = (): void => {
    dialog()?.close();
  };
  /** Where the person looks: in the dialog while it is open, which covers the buttons. */
  const refuse = step === 'closed' ? setProblem : setFault;
  const cut = (picked: Blob): void => {
    setFile(picked);
    open('crop');
  };
  const take = (picked: File | undefined): void => {
    if (picked === undefined || disabled || busy !== undefined) return;
    // A file has no type where the system does not know its kind, as HEIC on some: reading it tells
    const type = picked.type === '' ? 'image/' : picked.type;
    if (!type.startsWith('image/') || !accepts({ name: picked.name, type }, accept)) {
      refuse(words.cannotRead);
    } else if (maxFileSize !== undefined && picked.size > maxFileSize) {
      const most = new Intl.NumberFormat(locale, {
        style: 'unit',
        unit: 'megabyte',
        maximumFractionDigits: 1,
      });
      refuse(words.tooLarge(most.format(maxFileSize / MEGA)));
    } else {
      cut(picked);
    }
  };
  const save = async (): Promise<void> => {
    setBusy('save');
    setFault(undefined);
    try {
      const picture = await crop.controls.toBlob({
        width: size,
        type: props.type ?? TYPES,
        ...(props.quality === undefined ? {} : { quality: props.quality }),
      });
      await onSave(picture);
      setShown({ over: src, address: URL.createObjectURL(picture) });
      setSaid(words.pictureSaved);
      close();
    } catch {
      setFault(words.cannotSave);
    } finally {
      setBusy(undefined);
    }
  };
  const remove = async (): Promise<void> => {
    setBusy('remove');
    setProblem(undefined);
    try {
      await onRemove?.();
      setShown({ over: src, address: undefined });
      setSaid(words.pictureRemoved);
    } catch {
      setProblem(words.cannotRemove);
    } finally {
      setBusy(undefined);
    }
  };
  const shoot = async (): Promise<void> => {
    const photo = await shutter?.shoot();
    // `accept` and `maxFileSize` are about files that people choose: this one was made here
    if (photo !== undefined) cut(photo);
  };

  const picture = shown !== undefined && shown.over === src ? shown.address : src;
  const off = disabled || busy !== undefined;
  return (
    <div
      className={s['upload']}
      role="group"
      aria-label={name}
      {...pickFiles({ take, isOff: () => off, setIsOver })}
    >
      <span className={s['now']}>
        <Avatar
          name={name}
          size="xl"
          square={square}
          isNamed
          {...(picture === undefined ? {} : { src: picture })}
        />
        {isOver ? (
          <span className={cx(s['drop'], square && s['is-square'])}>{words.dropPicture}</span>
        ) : null}
      </span>
      <div className={s['side']}>
        <div className={s['buttons']}>
          <Button
            disabled={off}
            onClick={() => document.querySelector<HTMLInputElement>(`[id="${id}-file"]`)?.click()}
          >
            <Icon name={<ImageIcon />} />
            {picture === undefined ? words.choosePicture : words.changePicture}
          </Button>
          {camera && hasCamera ? (
            <Button disabled={off} onClick={() => open('camera')}>
              <Icon name={<CameraIcon />} />
              {words.takePhoto}
            </Button>
          ) : null}
          {onRemove !== undefined && picture !== undefined ? (
            <Button
              quiet
              disabled={disabled}
              busy={busy === 'remove'}
              onClick={() => void remove()}
            >
              <Icon name={<TrashIcon />} />
              {words.removePicture}
            </Button>
          ) : null}
        </div>
        {props.hint === undefined ? null : <span className={s['hint']}>{props.hint}</span>}
        {problem === undefined ? null : (
          <span className={s['problem']} role="alert">
            {problem}
          </span>
        )}
      </div>
      <input
        id={`${id}-file`}
        className={s['file']}
        type="file"
        accept={accept}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e: PickEvent) => {
          const input = e.currentTarget instanceof HTMLInputElement ? e.currentTarget : null;
          take(input?.files?.[0]);
          if (input !== null) input.value = ''; // so that the same file can be chosen again
        }}
      />
      <Dialog
        id={id}
        title={step === 'camera' ? words.takePhoto : words.adjustPicture}
        className={s['editor']}
        onCancel={(e: StopEvent) => {
          // Not while it is being sent: the answer would arrive at nothing
          if (busy !== undefined) e.preventDefault();
        }}
        onClose={() => {
          setStep('closed');
          setFile(null);
          setFault(undefined);
        }}
      >
        {step === 'camera' ? (
          <Camera
            label={words.takePhoto}
            round={!square}
            onReady={setShutter}
            onFail={() => {
              close();
              setProblem(words.noCamera);
            }}
          />
        ) : null}
        {step === 'crop' ? (
          <ImageCrop crop={crop} label={words.adjustPicture} round={!square} />
        ) : null}
        {fault === undefined ? null : (
          <p className={s['problem']} role="alert">
            {fault}
          </p>
        )}
        <DialogActions>
          <Button disabled={busy !== undefined} onClick={close}>
            {words.cancel}
          </Button>
          {step === 'camera' ? (
            <Button tone="primary" disabled={shutter === undefined} onClick={() => void shoot()}>
              {words.takePhoto}
            </Button>
          ) : (
            <Button
              tone="primary"
              disabled={crop.state.status !== 'ready'}
              busy={busy === 'save'}
              onClick={() => void save()}
            >
              {words.save}
            </Button>
          )}
        </DialogActions>
      </Dialog>
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
