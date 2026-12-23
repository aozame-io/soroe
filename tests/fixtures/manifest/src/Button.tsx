export type ButtonProps = {
  /** The text on the button. */
  label: string;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  onClick?: () => void;
  /** Where the button leads: an address, or how to make one. */
  href?: string | ((page: number) => string);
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
