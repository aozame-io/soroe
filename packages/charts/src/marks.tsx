/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { styleOf } from './cx';
import { colorOf, type ChartMark } from './data';
import { placeOf, type Scale } from './scale';

import s from './chart.module.css';

/** The lines across the plot, each with its name. What is outside the axis has none. */
export function MarkLines({ scale, marks }: { scale: Scale; marks: readonly ChartMark[] }) {
  return (
    <>
      {marks
        .filter(({ value }) => value >= scale.min && value <= scale.max)
        .map(({ label, value, color }) => (
          <span
            key={`${label} ${value}`}
            className={s['mark']}
            style={styleOf({
              bottom: `${placeOf(scale, value)}%`,
              ...(color === undefined ? {} : { '--mark': colorOf(color, 0) }),
            })}
          >
            <span className={s['mark-name']}>{label}</span>
          </span>
        ))}
    </>
  );
}

/** The same for screen readers: every one, also those outside the axis. */
export function MarkTexts({
  marks,
  write,
}: {
  marks: readonly ChartMark[];
  write: (value: number) => string;
}) {
  return (
    <>
      {marks.map(({ label, value }) => (
        <div key={`${label} ${value}`} className={s['hidden']}>
          {`${label}: ${write(value)}`}
        </div>
      ))}
    </>
  );
}
