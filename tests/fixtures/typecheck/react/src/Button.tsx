import type { ReactNode } from 'react';

export type ButtonProps = {
  label: string;
  size?: 'small' | 'medium' | 'large';
  primary?: boolean;
  icon?: ReactNode;
  onClick?: () => void;
};

export function Button({ label, size = 'medium', primary = false, icon, onClick }: ButtonProps) {
  return (
    <button type="button" data-size={size} data-primary={primary} onClick={onClick}>
      {icon}
      {label}
    </button>
  );
}
