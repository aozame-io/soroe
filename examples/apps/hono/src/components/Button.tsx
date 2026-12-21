export type ButtonProps = {
  label: string;
  variant?: 'primary' | 'secondary' | 'danger' | undefined;
  size?: 'sm' | 'md' | 'lg' | undefined;
  disabled?: boolean | undefined;
  loading?: boolean | undefined;
  type?: 'button' | 'submit' | undefined;
  onClick?: (() => void) | undefined;
};

export function Button({
  label,
  variant = 'secondary',
  size = 'md',
  disabled = false,
  loading = false,
  type = 'button',
  onClick,
}: ButtonProps) {
  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      className={`btn btn--${variant} btn--${size}`}
      disabled={disabled || loading}
      aria-busy={String(loading)}
      onClick={() => onClick?.()}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : null}
      {label}
    </button>
  );
}
