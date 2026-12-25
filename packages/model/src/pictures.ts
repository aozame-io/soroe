/**
 * How many pixels a picture has, by what it says of itself: a few bytes can unpack to gigabytes. It is
 * read as browsers read it. Where they could find another size, there is none here.
 */

/** So many parts of a picture are gone through, at the most. Real ones have some tens. */
const STEPS = 10_000;

const known = (pixels: number): number | undefined => (pixels > 0 ? pixels : undefined);

/** A JPEG is a row of parts, each with its length. The one that has the size begins the picture. */
function jpeg(view: DataView): number | undefined {
  let at = 2;
  // oxlint-disable-next-line no-restricted-syntax -- the next part begins where this one ends
  for (let step = 0; step < STEPS && at + 9 <= view.byteLength; step += 1) {
    if (view.getUint8(at) !== 0xff) return undefined;
    const kind = view.getUint8(at + 1);
    // Any number of 0xFF may stand before a part
    if (kind === 0xff) {
      at += 1;
      continue;
    }
    // These have no length: 01 and D0 to D7. After D8, D9 and DA there is no size to come
    if (kind < 0xc0 || (kind >= 0xd0 && kind <= 0xda)) return undefined;
    const isFrame = kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind);
    if (isFrame) return known(view.getUint16(at + 5) * view.getUint16(at + 7));
    const length = view.getUint16(at + 2);
    if (length < 2) return undefined;
    at += 2 + length;
  }
  return undefined;
}

function webp(view: DataView): number | undefined {
  const kind = view.getUint32(12);
  const low = (at: number, bits: number): number => view.getUint32(at, true) % 2 ** bits;
  // `VP8X`, `VP8L` and `VP8 `
  if (kind === 0x56_50_38_58) return (low(24, 24) + 1) * (low(27, 24) + 1);
  if (kind === 0x56_50_38_4c)
    return (low(21, 14) + 1) * ((Math.floor(view.getUint32(21, true) / 2 ** 14) % 2 ** 14) + 1);
  return kind === 0x56_50_38_20 ? known(low(26, 14) * low(28, 14)) : undefined;
}

/** `meta`, `iprp`, `ipco` and `ispe`: the size is in a box in a box in a box in a box. */
const [META, SIZES, SIZE] = [0x6d_65_74_61, [0x69_70_72_70, 0x69_70_63_6f], 0x69_73_70_65];
/** An AVIF counts for no less than 4096 by 4096: what is packed in it may be larger than it says. */
const AVIF = 2 ** 24;

/** The largest size in an AVIF, which can be put together from smaller pictures. */
function avif(view: DataView): number | undefined {
  let most: number | undefined;
  // It grows while it is walked
  const walk: [from: number, to: number][] = [[0, view.byteLength]];
  let step = 0;
  // oxlint-disable-next-line no-restricted-syntax -- it grows while it is walked, which `forEach` does not follow
  for (const [from, to] of walk)
    // oxlint-disable-next-line no-restricted-syntax -- as above, inside a box
    for (let at = from; at + 8 <= to;) {
      step += 1;
      const [length, kind] = [view.getUint32(at), view.getUint32(at + 4)];
      if (step > STEPS || length < 8) return undefined;
      const end = Math.min(at + length, to);
      if (kind === META) walk.push([at + 12, end]);
      if (SIZES.includes(kind)) walk.push([at + 8, end]);
      if (kind === SIZE && at + 20 <= end)
        most = Math.max(most ?? AVIF, view.getUint32(at + 12) * view.getUint32(at + 16));
      at += length;
    }
  return most;
}

/** The pixels of a PNG, JPEG, WebP or AVIF. `undefined` for all else, and where it does not tell. */
export function pixelsOf(bytes: Uint8Array): number | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 32) return undefined;
  const [start, next, third] = [view.getUint32(0), view.getUint32(4), view.getUint32(8)];
  // The size of a PNG is in its first part, `IHDR`
  if (start === 0x89_50_4e_47)
    return view.getUint32(12) === 0x49_48_44_52
      ? known(view.getUint32(16) * view.getUint32(20))
      : undefined;
  if (view.getUint16(0) === 0xff_d8) return jpeg(view);
  // `RIFF` and `WEBP`
  if (start === 0x52_49_46_46 && third === 0x57_45_42_50) return webp(view);
  // `ftyp`, then `avif` or `mif1`
  const isAvif = next === 0x66_74_79_70 && [0x61_76_69_66, 0x6d_69_66_31].includes(third);
  return isAvif ? avif(view) : undefined;
}
