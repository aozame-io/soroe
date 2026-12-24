/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CameraIcon, CheckIcon, CloseIcon, ResetIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { Button, IconButton } from '../button';
import { Icon } from '../icon';
import type { LookProps } from '../look';
import type { CameraError, Photo, PhotoOptions } from './camera';
import { cameraReasons } from './cameraReasons';
import { CameraView } from './cameraView';
import { useWords } from './context';
import { useCamera, type CameraOptions } from './useCamera';
import { useMainFocus } from './useMainFocus';

import s from './camera.module.css';

export type PhotoCameraProps = LookProps &
  Pick<CameraOptions, 'height' | 'onError' | 'side' | 'source' | 'width'> &
  PhotoOptions & {
    /** What is photographed, for screen readers: `Receipt`. */
    label: string;
    /** Gets the photo. Nothing is sent anywhere: the app uploads the `blob`, or shows it. */
    onPhoto: (photo: Photo) => void;
    /** Hands over each photo at once, and stays on for the next. Else the person looks at it first, and can take it again. */
    continuous?: boolean;
    /** Starts by itself when it comes on the page: for a dialog that a press on `Take a photo` opened. */
    autoStart?: boolean;
    /** Other words for the reasons: `{ denied: 'Choose a file below.' }`. */
    errors?: Partial<Record<CameraError, ReactNode>>;
    /** The text of the button that starts: `Use the camera`. */
    startLabel?: string;
  };

type Taken = Photo & { url: string };

/** Takes a photo with the camera of the device. The person looks at it, takes it again, or hands it to the app. */
export function PhotoCamera(props: PhotoCameraProps) {
  const { label, onPhoto, continuous = false, autoStart = false, errors, startLabel } = props;
  const { side, width, height, onError, source, type, quality, ...look } = props;
  const words = useWords();
  const { rootRef, hold } = useMainFocus();
  const camera = useCamera({ side, width, height, onError, source });
  const [taken, setTaken] = useState<Taken | undefined>(undefined);
  const [said, setSaid] = useState('');
  const isTakingRef = useRef(false);
  const { state, error } = camera;

  useEffect(() => {
    if (autoStart) camera.start();
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 置かれたときに 1 回だけ
  }, []);
  useEffect(() => {
    if (state === 'on') setSaid(words.cameraOn);
    // Stopped while a photo was looked at: unplugged, for one
    if (state === 'off') setTaken(undefined);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 映り始めたときに 1 回だけ言う
  }, [state]);
  const url = taken?.url;
  useEffect(
    () => () => {
      if (url !== undefined) URL.revokeObjectURL(url);
    },
    [url],
  );

  const shoot = async (): Promise<void> => {
    if (isTakingRef.current) return;
    isTakingRef.current = true;
    // Empty first, so that a second photo is said again
    setSaid('');
    try {
      const photo = await camera.take({ type, quality });
      if (photo === undefined) return;
      setSaid(words.photoTaken);
      if (continuous) {
        onPhoto(photo);
      } else {
        hold();
        setTaken({ ...photo, url: URL.createObjectURL(photo.blob) });
      }
    } finally {
      isTakingRef.current = false;
    }
  };
  const close = (): void => {
    hold();
    setSaid('');
    camera.stop();
  };

  return (
    <CameraView
      size={look.size}
      accent={look.accent}
      className={look.className}
      style={look.style}
      camera={camera}
      rootRef={rootRef}
      label={label}
      startLabel={startLabel ?? words.openCamera}
      onStart={() => {
        hold();
        camera.start();
      }}
      shape="picture"
      still={taken !== undefined}
      over={
        taken === undefined ? null : (
          <img className={s['photo']} src={taken.url} alt={`${label}: ${words.photoTaken}`} />
        )
      }
      problem={error === undefined ? undefined : (errors?.[error] ?? cameraReasons(words)[error])}
      said={said}
    >
      {taken === undefined ? (
        <>
          <Button key="take" data-main="" tone="primary" onClick={() => void shoot()}>
            <Icon name={CameraIcon} />
            {words.takePhoto}
          </Button>
          <IconButton key="close" icon={<CloseIcon />} label={words.close} onClick={close} />
        </>
      ) : (
        <>
          <Button
            key="use"
            data-main=""
            tone="primary"
            onClick={() => {
              const { blob, width: wide, height: high } = taken;
              close();
              onPhoto({ blob, width: wide, height: high });
            }}
          >
            <Icon name={CheckIcon} />
            {words.usePhoto}
          </Button>
          <Button
            key="again"
            onClick={() => {
              hold();
              setSaid('');
              setTaken(undefined);
            }}
          >
            <Icon name={ResetIcon} />
            {words.retakePhoto}
          </Button>
        </>
      )}
    </CameraView>
  );
}
