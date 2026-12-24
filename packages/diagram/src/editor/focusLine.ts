/** After a press the place that has the focus gets no line around it (`data-pointer`), until the focus went elsewhere. */
export function watchFocus(host: HTMLElement, signal: AbortSignal): void {
  host.addEventListener(
    'blur',
    () => {
      // Another window in front takes the focus from the page, but not from the drawing in it
      if (document.activeElement !== host) delete host.dataset['pointer'];
    },
    { signal },
  );
}
