/**
 * A key that belongs to an input method, which turns letters into Japanese or Chinese words. Safari says 229 and
 * not `isComposing` for the Enter that ends a word.
 */
export function isComposing(event: object): boolean {
  const native: { isComposing?: boolean; keyCode?: number } = event;
  return native.isComposing === true || native.keyCode === 229;
}
