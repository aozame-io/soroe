export type ButtonProps = {
  /** The text on the button. */
  label: string;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  onClick?: () => void;
};

/**
 * The main action button.
 * @summary Clickable action
 * @since 1.0
 */
export function Button({ label, variant = 'secondary', disabled, onClick }: ButtonProps) {
  return (
    <button type="button" className={variant} disabled={disabled} onClick={onClick}>
      {label}
    </button>
  );
}
