import type { ReactNode } from 'react';

import './button.css';

export type ButtonProps = {
  /** Visual style of the button */
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  label: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
  /** Optional icon rendered before the label */
  icon?: ReactNode;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

export function Button({
  variant = 'primary',
  size = 'medium',
  label,
  disabled,
  type = 'button',
  icon,
  onClick,
}: ButtonProps) {
  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      className={`acme-btn acme-btn--${variant} acme-btn--${size}`}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
      {label}
    </button>
  );
}
