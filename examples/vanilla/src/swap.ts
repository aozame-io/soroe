/** Changes the page with a cross-fade. The browsers without view transitions are not thought of here. */
export function swap(change: () => void): void {
  document.startViewTransition(change);
}
