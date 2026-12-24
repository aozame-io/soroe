/** Saves the file as it came. */

/** The name a saved file gets: the app's, that of the address, or `document.xlsx`. */
export function fileNameOf(given: string | boolean, source: unknown, ending: string): string {
  if (typeof given === 'string' && given !== '') return given;
  if (source instanceof File) return source.name;
  if (typeof source === 'string' || source instanceof URL) {
    const path = String(source).split(/[?#]/u)[0] ?? '';
    const last = path.split('/').at(-1) ?? '';
    let name = last;
    try {
      name = decodeURIComponent(last);
    } catch {
      // Not what `encodeURIComponent` writes: kept as it is
    }
    if (/\.\w{3,4}$/u.test(name)) return name;
  }
  return `document.${ending}`;
}

/** What a link with `download` does, for bytes that are here already. */
export function saveBytes(bytes: Uint8Array<ArrayBuffer>, name: string): void {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // The browser has taken the address by the time the click returns; Safari wants a moment more
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
