/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */

/** What a control that is no field of the browser sends with its form: a hidden field for each value. */
export function FormValue({ name, value, disabled = false }: FormValueProps) {
  if (name === undefined) return null;
  const values = typeof value === 'string' ? [value] : value;
  return (
    <>
      {values.map((one) => (
        <input key={one} type="hidden" name={name} value={one} disabled={disabled} />
      ))}
    </>
  );
}
type FormValueProps = {
  name: string | undefined;
  value: string | readonly string[];
  disabled?: boolean | undefined;
};
