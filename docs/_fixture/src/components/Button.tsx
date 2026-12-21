export type ButtonProps = {
  /** Text inside the button */
  label: string;
  /** Use for the main action of a view */
  primary?: boolean;
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  /** Optional background color */
  backgroundColor?: string;
  onClick?: () => void;
};

/** A button that starts an action. */
export function Button({
  label,
  primary = false,
  size = 'medium',
  disabled = false,
  backgroundColor,
  onClick,
}: ButtonProps) {
  const padding = { small: '4px 10px', medium: '8px 16px', large: '12px 24px' }[size];
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        padding,
        border: 0,
        borderRadius: 6,
        background: backgroundColor ?? (primary ? '#3d4fd6' : '#e3e6ea'),
        color: primary ? '#fff' : '#1d2330',
      }}
    >
      {label}
    </button>
  );
}
