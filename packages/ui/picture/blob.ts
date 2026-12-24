/** The file of a canvas. */
const TYPES = { png: 'image/png', webp: 'image/webp' } as const;

export async function blobOf(canvas: HTMLCanvasElement, format: keyof typeof TYPES): Promise<Blob> {
  const type = TYPES[format];
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type);
  });
  // A browser that cannot write a type writes a PNG instead, without a word
  if (blob?.type !== type)
    throw new Error(`This browser cannot write ${format.toUpperCase()} pictures`);
  return blob;
}
