import { Button as UiButton } from '@najimu/ui/react';
import type { ReactNode } from 'react';

export type ButtonProps = {
  /** What happens on click, as a verb: "Add a task" */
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

/** What each variant is in Najimu's words */
const LOOKS = {
  primary: { tone: 'primary' },
  secondary: {},
  ghost: { quiet: true },
  danger: { tone: 'danger' },
} as const;
const SIZES = { small: 's', medium: 'm', large: 'l' } as const;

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
    <UiButton
      type="button"
      className="button"
      {...LOOKS[variant]}
      size={SIZES[size]}
      busy={loading}
      disabled={disabled}
      onClick={() => onClick?.()}
    >
      {icon}
      {label}
    </UiButton>
  );
}
