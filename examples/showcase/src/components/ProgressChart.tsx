import { useTranslation } from 'react-i18next';

export type ProgressChartProps = {
  /** Tasks done each week, oldest first */
  done: number[];
  /** How many of the latest weeks to draw */
  weeks?: number;
  kind?: 'bars' | 'line';
  color?: string;
  /** Draws the average as a dashed line */
  showAverage?: boolean;
};

const WIDTH = 520;
const HEIGHT = 220;

/** Tasks done each week, drawn in plain SVG. */
export function ProgressChart({
  done,
  weeks = 12,
  kind = 'bars',
  color = 'var(--najimu-accent)',
  showAverage = true,
}: ProgressChartProps) {
  const { t } = useTranslation();
  const shown = done.slice(-weeks);
  const top = Math.max(...shown, 1);
  const average = shown.reduce((sum, n) => sum + n, 0) / Math.max(shown.length, 1);
  const step = WIDTH / Math.max(shown.length, 1);
  const y = (n: number) => HEIGHT - (n / top) * (HEIGHT - 16);
  const points = shown.map((n, i) => `${String(i * step + step / 2)},${String(y(n))}`).join(' ');
  return (
    <figure className="chart">
      <figcaption>
        <span>{t('weeklyDone')}</span>
        <strong>{t('onAverage', { average: Math.round(average) })}</strong>
      </figcaption>
      <svg
        viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT + 10)}`}
        role="img"
        aria-label={t('doneOfWeeks', { weeks: shown.length })}
      >
        {kind === 'bars' ? (
          shown.map((n, i) => (
            <rect
              // oxlint-disable-next-line react/no-array-index-key -- a week is its position
              key={i}
              x={i * step + step * 0.15}
              y={y(n)}
              width={step * 0.7}
              height={HEIGHT - y(n)}
              rx="6"
              fill={color}
              // The latest week stands out
              opacity={i === shown.length - 1 ? 1 : 0.55}
            />
          ))
        ) : (
          <polyline
            points={points}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        <rect className="chart__shelf" y={HEIGHT + 4} width={WIDTH} height="6" rx="3" />
        {showAverage ? (
          <line
            x1="0"
            x2={WIDTH}
            y1={y(average)}
            y2={y(average)}
            stroke="var(--muted)"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
        ) : null}
      </svg>
    </figure>
  );
}
