/** Hands a file to the browser, which saves it where its downloads go. */
export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // The download starts after this turn: the address has to live until then
  setTimeout(URL.revokeObjectURL.bind(URL), 60_000, url);
}
