/**
 * What tells one file from another. An app often makes the source anew every time it draws:
 * `new URL(…)`, or `new Uint8Array(buffer)` over bytes it keeps. Those are the same file, and the viewer
 * must not open it again, which would draw again, and so on without end.
 */
import type { PdfSource } from './engine';

/** Equal for the same file: the address as text, or the memory the bytes are in and which part of it. */
export function sameAs(source: PdfSource): readonly [where: unknown, from: number, length: number] {
  if (source instanceof URL) return [source.href, 0, 0];
  if (source instanceof Uint8Array) return [source.buffer, source.byteOffset, source.byteLength];
  return [source, 0, 0];
}
