import type { ReactNode } from 'react';

export type ButtonProps = {
  /** What happens on click, as a verb: "Add to cart" */
  label: string;
  /** One primary per view */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'small' | 'medium' | 'large';
  /** Shown before the label */
  icon?: ReactNode;
  /** Shows a spinner and ignores clicks */
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

export function Button({
  label,
  variant = 'secondary',
  size = 'medium',
  icon,
  loading = false,
  disabled = false,
  onClick,
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`button button--${variant} button--${size}`}
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={() => {
        if (!loading) onClick?.();
      }}
    >
      {loading ? <span className="button__spinner" /> : icon}
      {label}
    </button>
  );
}
