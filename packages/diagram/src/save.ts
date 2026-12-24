/** Hands a file to the reader. */
export function saveBlob(file: Blob, name: string, page: Document = document): void {
  const url = URL.createObjectURL(file);
  const link = page.createElement('a');
  link.href = url;
  link.download = name;
  link.hidden = true;
  page.body.append(link);
  link.click();
  link.remove();
  // The browser has taken the address by the time the click returns; Safari wants a moment more
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
/** Hands a text to the reader as a file. */
export const saveText = (text: string, name: string, type: string): void =>
  saveBlob(new Blob([text], { type }), name);
