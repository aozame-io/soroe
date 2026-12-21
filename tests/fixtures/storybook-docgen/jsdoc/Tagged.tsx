// Storybook 11.0.7 に通した題材（expected.json がその出力）。docgen の比較に使う。
export type TaggedProps = {
  /**
   * The visible text.
   * @deprecated Use `children` instead.
   */
  label?: string;
  /**
   * How big it is.
   * @default 'md'
   * @see https://example.com
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * Called on click.
   * @param id The id of the item
   * @returns Nothing useful
   */
  onPick?: (id: string) => void;
  /** Plain description only. */
  tone?: string;
};

/**
 * A component with JSDoc tags.
 *
 * Second paragraph with **markdown**.
 * @deprecated Use NewTagged.
 */
// oxlint-disable-next-line typescript/no-deprecated -- Storybook と見比べる題材なので、非推奨の prop もそのまま受け取る
export function Tagged({ label, size, onPick, tone = 'calm' }: TaggedProps) {
  return (
    <button type="button" onClick={() => onPick?.('x')} data-size={size} data-tone={tone}>
      {label}
    </button>
  );
}
