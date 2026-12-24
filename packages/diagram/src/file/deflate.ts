/** The short form of a page in a `.drawio` file: the XML as `encodeURIComponent` writes it, deflated, in base64. */
export async function through(
  bytes: Uint8Array<ArrayBuffer>,
  change: CompressionStream | DecompressionStream,
): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([bytes]).stream().pipeThrough(change);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function inflated(text: string): Promise<string> {
  const packed = Uint8Array.from(atob(text.trim()), (char) => char.codePointAt(0) ?? 0);
  const bytes = await through(packed, new DecompressionStream('deflate-raw'));
  return decodeURIComponent(new TextDecoder().decode(bytes));
}
