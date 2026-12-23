/** Saves bytes as a file of the user's, under a name: what a link with `download` does. */
export function saveBytes(bytes: Uint8Array, name: string, doc: Document = document): void {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }));
  const link = doc.createElement('a');
  link.href = url;
  link.download = name;
  link.hidden = true;
  doc.body.append(link);
  link.click();
  link.remove();
  // The browser has taken the address by the time the click returns; Safari wants a moment more
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
