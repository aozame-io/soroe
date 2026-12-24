/** How many pixels a picture has, from its first bytes: a few of them can unpack to gigabytes. */

/** Counted for a picture that does not tell: 4096 by 4096. */
const UNKNOWN = 2 ** 24;

/** So much of a picture is enough to find its size in. */
export const HEAD = 65_536;

/** A JPEG is a row of parts, each with its length. The one that has the size begins the picture. */
function jpeg(view: DataView): number {
  let at = 2;
  while (at + 9 <= view.byteLength && view.getUint8(at) === 0xff) {
    const kind = view.getUint8(at + 1);
    const isFrame = kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind);
    if (isFrame) return view.getUint16(at + 5) * view.getUint16(at + 7);
    at += 2 + view.getUint16(at + 2);
  }
  return UNKNOWN;
}

function webp(view: DataView): number {
  const kind = view.getUint32(12);
  const low = (at: number, bits: number): number => view.getUint32(at, true) % 2 ** bits;
  // `VP8X`, `VP8L` and `VP8 `
  if (kind === 0x56_50_38_58) return (low(24, 24) + 1) * (low(27, 24) + 1);
  if (kind === 0x56_50_38_4c)
    return (low(21, 14) + 1) * ((Math.floor(view.getUint32(21, true) / 2 ** 14) % 2 ** 14) + 1);
  return kind === 0x56_50_38_20 ? low(26, 14) * low(28, 14) : UNKNOWN;
}

export function pixelsOf(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 32) return 0;
  if (view.getUint32(0) === 0x89_50_4e_47) return view.getUint32(16) * view.getUint32(20);
  if (view.getUint16(0) === 0xff_d8) return jpeg(view);
  return view.getUint32(0) === 0x52_49_46_46 ? webp(view) : UNKNOWN;
}
