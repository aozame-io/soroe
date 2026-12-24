/**
 * How large a pixel of this page is on the screen: a page in an iframe may be shown smaller, as in a
 * catalog that zooms its canvas. The frame's own transform tells it; its box on the screen also gets
 * narrower when a device is turned.
 */
export function canvasScale(): number {
  try {
    const frame = globalThis.frameElement;
    if (!frame) return 1;
    // `matrix(0.5, 0, 0, 0.5, 0, 0)`, or `none`
    const scale = Number(/\(([\d.]+)/u.exec(getComputedStyle(frame).transform)?.[1]);
    return scale > 0 ? scale : 1;
  } catch {
    return 1; // a page of another origin
  }
}
