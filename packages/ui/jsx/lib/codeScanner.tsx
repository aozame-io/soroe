/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useState, type ReactNode } from '#jsx';

import { Button } from '../button';
import type { LookProps } from '../look';
import type { CameraError } from './camera';
import { cameraReasons } from './cameraReasons';
import { CameraView } from './cameraView';
import { useWords } from './context';
import { canRead, type ReadOptions, type ScannedCode } from './scan';
import { useCamera, type CameraOptions } from './useCamera';
import { useCodeReading } from './useCodeReading';
import { useMainFocus } from './useMainFocus';

import s from './camera.module.css';

/** `noReader`: this browser reads no codes, and the app gave no reader, or that one did not load. */
export type ScanError = CameraError | 'noReader';

export type CodeScannerProps = LookProps &
  Pick<CameraOptions, 'side' | 'source'> &
  ReadOptions & {
    /** What is scanned, for screen readers: `Ticket`. */
    label: string;
    /** Gets what was read. Anyone can print a code: check it before you open an address or add a product. */
    onScan: (code: ScannedCode) => void;
    /** Told why nothing can be read. The words are shown here already. */
    onError?: (error: ScanError) => void;
    /** Stays on for the next code: for a list of products. The same code counts again once it was out of sight for 2 seconds. */
    continuous?: boolean;
    /** Starts by itself when it comes on the page: for a dialog that a press on `Scan` opened. */
    autoStart?: boolean;
    /** Other words for the reasons: `{ noReader: 'Type the number of the ticket.' }`. */
    errors?: Partial<Record<ScanError, ReactNode>>;
    /** The text of the button that starts: `Scan a code`. */
    startLabel?: string;
    /** The line below the picture: `Hold the code inside the frame`. */
    hint?: ReactNode;
  };

/** Reads a QR code or a barcode with the camera of the device, and hands the text to the app. */
export function CodeScanner(props: CodeScannerProps) {
  const { label, onScan, onError, continuous = false, autoStart = false, errors } = props;
  const { startLabel, hint, side, source, kinds, loadDetector, ...look } = props;
  const words = useWords();
  const { rootRef, hold } = useMainFocus();
  const [hasNoReader, setHasNoReader] = useState(false);
  const [said, setSaid] = useState('');
  // Larger pictures take longer to read, and codes are held close
  const camera = useCamera({ side, source, onError, width: 1280, height: 720 });
  const { state } = camera;
  const error: ScanError | undefined = hasNoReader ? 'noReader' : camera.error;

  const giveUp = (): void => {
    hold();
    camera.stop();
    setSaid('');
    setHasNoReader(true);
    onError?.('noReader');
  };
  const start = (): void => {
    setHasNoReader(false);
    setSaid('');
    // Nobody is asked for a camera that would be of no use
    if (canRead({ loadDetector })) camera.start();
    else giveUp();
  };
  useEffect(() => {
    if (autoStart) start();
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 置かれたときに 1 回だけ
  }, []);
  useEffect(() => {
    if (state === 'on') setSaid(words.cameraOn);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 映り始めたときに 1 回だけ言う
  }, [state]);
  useCodeReading({
    video: camera.video,
    isOn: state === 'on',
    options: { kinds, loadDetector },
    onCode: (code) => {
      if (!continuous) {
        hold();
        camera.stop();
      }
      setSaid(words.codeRead(code.text));
      onScan(code);
    },
    onBroken: giveUp,
  });

  const reasons = { ...cameraReasons(words), noReader: words.scanUnsupported };
  return (
    <CameraView
      size={look.size}
      accent={look.accent}
      className={look.className}
      style={look.style}
      camera={camera}
      rootRef={rootRef}
      label={label}
      startLabel={startLabel ?? words.scanCode}
      onStart={() => {
        hold();
        start();
      }}
      shape="square"
      over={<span className={s['frame']} />}
      problem={error === undefined ? undefined : (errors?.[error] ?? reasons[error])}
      said={said}
    >
      <span className={s['hint']}>{hint ?? words.scanHint}</span>
      <Button
        data-main=""
        onClick={() => {
          hold();
          setSaid('');
          camera.stop();
        }}
      >
        {words.cancel}
      </Button>
    </CameraView>
  );
}
