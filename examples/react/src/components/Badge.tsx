export interface BadgeProps {
  text: string;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  /** Custom background color (overrides tone) */
  color?: string;
  pill?: boolean;
}

const TONES = {
  neutral: ['#eef0f3', '#3b4250'],
  info: ['#e5efff', '#1f5fd6'],
  success: ['#e3f6ea', '#1f7a45'],
  warning: ['#fff4d6', '#8a5d00'],
  danger: ['#fde8eb', '#a3182f'],
} as const;

export function Badge({ text, tone = 'neutral', color, pill = true }: BadgeProps) {
  const [bg, fg] = TONES[tone];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: pill ? 999 : 4,
        background: color ?? bg,
        color: fg,
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {text}
    </span>
  );
}
