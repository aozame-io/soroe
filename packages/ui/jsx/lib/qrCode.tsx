/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { DARK, drawQr, LIGHT, type QrCodeOptions } from './codeDrawing';
import { CodeView, type CodeViewProps } from './codeView';
import { useWords } from './context';

import s from './codes.module.css';

export type QrCodeProps = CodeViewProps &
  QrCodeOptions & {
    /** What it holds: an address, or any other text. Up to 2,331 bytes, but a short one is easier to read. */
    value: string;
    /** What it is for, said to screen readers: `Code for the menu`. Else `QR code`. */
    label?: string;
    /** A small picture in the middle, for the eye only. It covers a part of the code, so the level becomes `H`. */
    logo?: ReactNode;
  };

/** How much of the side the logo takes. It covers a sixteenth of the code, and `H` stands for much more. */
const LOGO = 0.25;

/** A text as a QR code, for a phone to read. Put the address beside it too, for those who are on the phone already. */
export function QrCode(props: QrCodeProps) {
  const { value, label, logo, level, margin, width, ...rest } = props;
  const words = useWords();
  // What draws nothing is no logo: `logo={isShown && <Logo />}`
  const hasLogo = logo !== undefined && logo !== null && logo !== '' && typeof logo !== 'boolean';
  const drawing = drawQr(value, { level: hasLogo ? 'H' : level, margin, width });
  const inside = typeof drawing === 'string' ? 0 : 1 - ((margin ?? 4) * 2) / drawing.box.width;
  return (
    <CodeView {...rest} drawing={drawing} label={label ?? words.qrCode}>
      {hasLogo ? (
        <span
          className={s['logo']}
          aria-hidden="true"
          // On the white of the code, in every theme
          style={{
            width: `${(inside * LOGO * 100).toFixed(2)}%`,
            background: LIGHT,
            color: DARK,
          }}
        >
          {logo}
        </span>
      ) : null}
    </CodeView>
  );
}
