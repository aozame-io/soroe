import type { ReactNode } from 'react';

export type ButtonProps = {
  /** What happens on click, as a verb: "Add to cart" */
  label: string;
  /** One primary per view */
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'small' | 'medium' | 'large';
  /** Shown before the label */
  icon?: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
};

export function Button({
  label,
  variant = 'secondary',
  size = 'medium',
  icon,
  disabled = false,
  onClick,
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`button button--${variant} button--${size}`}
      disabled={disabled}
      onClick={() => onClick?.()}
    >
      {icon}
      {label}
    </button>
  );
}
