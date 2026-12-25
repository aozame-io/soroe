/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { showIn } from './camera';

import s from './avatarUpload.module.css';

export type Shutter = {
  /** The picture the camera shows at this moment, as a file. Undefined before the camera shows anything. */
  shoot: () => Promise<Blob | undefined>;
};

type CameraProps = {
  /** What the camera shows, for screen readers. */
  label: string;
  round: boolean;
  /** Gets the way to take the photo once the camera shows a picture, and undefined when it is gone. */
  onReady: (shutter: Shutter | undefined) => void;
  /** Not allowed, in use by another app, or there is none. */
  onFail: () => void;
};

/** As a mirror shows it, which is how people know their own face. The photo is the same picture. */
function shot(video: HTMLVideoElement): Promise<Blob | undefined> {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext('2d');
  if (context === null || canvas.width === 0) return Promise.resolve(undefined);
  context.setTransform(-1, 0, 0, 1, canvas.width, 0);
  context.drawImage(video, 0, 0);
  return new Promise((resolve) => {
    // Nothing is lost on the way to the cut: that step writes the format the app asked for
    canvas.toBlob((blob) => resolve(blob ?? undefined), 'image/png');
  });
}

/**
 * What the camera of the device sees, until a photo is taken of it. The picture stays in the page:
 * it is handed to the app only as the file that is cut from it.
 */
export function Camera({ label, round, onReady, onFail }: CameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isOn, setIsOn] = useState(false);
  const toldRef = useRef({ onReady, onFail });
  useEffect(() => {
    toldRef.current = { onReady, onFail };
  });
  useEffect(() => {
    let stream: MediaStream | undefined;
    let isGone = false;
    const start = async (): Promise<void> => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        const video = videoRef.current;
        // Closed while the browser asked for leave
        if (isGone || video === null) {
          stream.getTracks().forEach((track) => {
            track.stop();
          });
          return;
        }
        showIn(video, stream);
        await video.play();
        setIsOn(true);
        toldRef.current.onReady({ shoot: () => shot(video) });
      } catch {
        if (!isGone) toldRef.current.onFail();
      }
    };
    void start();
    return () => {
      isGone = true;
      // The light of the camera goes out
      (stream?.getTracks() ?? []).forEach((track) => {
        track.stop();
      });
      toldRef.current.onReady(undefined);
    };
  }, []);
  return (
    <div className={cx(s['camera'], round && s['is-round'])} aria-busy={isOn ? undefined : 'true'}>
      <video ref={videoRef} className={s['seen']} aria-label={label} playsInline muted />
    </div>
  );
}
