/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import type { LookProps } from '../look';
import type { NoCodeReason } from './barcodeBars';
import { DARK, LIGHT, type CodeDrawing } from './codeDrawing';
import { useWords } from './context';
import type { Words } from './words';

import s from './codes.module.css';

const codeWords = (words: Words): Record<NoCodeReason, string> => ({
  empty: words.codeEmpty,
  characters: words.codeCharacters,
  length: words.codeLength,
  checkDigit: words.codeCheckDigit,
  tooLong: words.codeTooLong,
});

/** What both kinds of codes take. */
export type CodeViewProps = Pick<LookProps, 'className' | 'style'> & {
  /** Other words for the reasons why there is no code: `{ tooLong: 'Use a shorter address.' }`. */
  errors?: Partial<Record<NoCodeReason, ReactNode>>;
};

type Props = CodeViewProps & {
  drawing: CodeDrawing | NoCodeReason;
  /** The name of the picture. */
  label: string;
  /** What stands on the code. */
  children?: ReactNode;
};

/** A code as a picture, or in its place the reason why there is none. */
export function CodeView({ drawing, label, errors, className, style, children }: Props) {
  const words = useWords();
  if (typeof drawing === 'string') {
    return (
      <span className={cx(s['no-code'], className)} style={style}>
        {errors?.[drawing] ?? codeWords(words)[drawing]}
      </span>
    );
  }
  const { box, width, height, path, labels } = drawing;
  return (
    <span className={cx(s['code'], className)} style={style}>
      <svg
        className={s['drawing']}
        role="img"
        aria-label={label}
        width={width}
        height={height}
        viewBox={`0 0 ${String(box.width)} ${String(box.height)}`}
      >
        <rect width={box.width} height={box.height} fill={LIGHT} />
        <path d={path} fill={DARK} />
        {labels.map(({ text, x, y, size }) => (
          <text
            key={text}
            x={x.join(' ')}
            y={y}
            fill={DARK}
            // Not `fontSize`: Preact and hono would not write it as `font-size`
            style={{ fontSize: `${String(size)}px` }}
          >
            {text}
          </text>
        ))}
      </svg>
      {children}
    </span>
  );
}
