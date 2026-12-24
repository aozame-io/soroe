/** A code as a PNG, for places that take no SVG. */

function load(address: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener('load', () => resolve(img));
    img.addEventListener('error', () => reject(new Error('The code could not be drawn.')));
    img.src = address;
  });
}

/**
 * Draws the SVG of a code (`qrCodeSvg`, `barcodeSvg`) as a PNG, in the browser. It is at least `width`
 * pixels wide: up to the next size where each cell is a whole number of pixels, so that no edge is blurred.
 */
export async function codeImage(svg: string, width = 1024): Promise<Blob> {
  const [, across = '1', down = '1'] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/u.exec(svg) ?? [];
  const scale = Math.max(1, Math.ceil(width / Number(across)));
  const address = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = await load(address);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(Number(across) * scale);
    canvas.height = Math.round(Number(down) * scale);
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob === null) reject(new Error('The code could not be written.'));
        else resolve(blob);
      }, 'image/png');
    });
  } finally {
    URL.revokeObjectURL(address);
  }
}
