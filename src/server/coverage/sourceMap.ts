/**
 * Just enough of Source Map v3 for coverage and the lines of errors: the map of each chunk of a test
 * build (inline with `--coverage`), decoded into points (generated offset → original file and line).
 */
import { array, object } from '#vendor/valibot.js';

import { readJson } from '../../shared/model/read';
import { shownText, text } from '../../shared/model/text';

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const DIGIT = new Map([...BASE64].map((c, i) => [c, i]));
const INLINE_MAP = /\/\/# sourceMappingURL=data:application\/json;base64,([A-Za-z0-9+/=]+)\s*$/u;

/** A mapped position: `offset` in the generated script, `line` (1-based) in `sources[source]`. */
export type MappedPoint = { offset: number; source: number; line: number };

export type DecodedMap = { sources: string[]; points: MappedPoint[] };

/** Decodes one segment's base64 VLQ fields. */
export function decodeVlq(segment: string): number[] {
  const values: number[] = [];
  let value = 0;
  let shift = 0;
  // oxlint-disable-next-line no-restricted-syntax -- speed: runs for every sign of a source map, which can have millions
  for (const char of segment) {
    const digit = DIGIT.get(char);
    if (digit === undefined) throw new Error(`invalid source map character ${char}`);
    value += (digit & 31) * 2 ** shift;
    if ((digit & 32) === 0) {
      values.push(value % 2 === 1 ? -Math.floor(value / 2) : value / 2);
      value = 0;
      shift = 0;
    } else {
      shift += 5;
    }
  }
  return values;
}

/** Offsets at which each line of `code` starts. */
function lineStarts(code: string): number[] {
  const starts = [0];
  // oxlint-disable-next-line no-restricted-syntax -- speed: jumps from line break to line break without cutting the code into lines
  for (let i = code.indexOf('\n'); i !== -1; i = code.indexOf('\n', i + 1)) starts.push(i + 1);
  return starts;
}

/** The points of a `mappings` string, in generated order. */
export function decodeMappings(mappings: string, code: string): MappedPoint[] {
  const starts = lineStarts(code);
  const points: MappedPoint[] = [];
  let source = 0;
  let line = 0;
  // oxlint-disable-next-line no-restricted-syntax -- stops where the code has no more lines
  for (const [genLine, text] of mappings.split(';').entries()) {
    const start = starts[genLine];
    if (start === undefined) break;
    let column = 0;
    text.split(',').forEach((segment) => {
      if (segment === '') return;
      const [dc = 0, ds, dl] = decodeVlq(segment);
      column += dc;
      if (ds === undefined || dl === undefined) return;
      source += ds;
      line += dl;
      points.push({ offset: start + column, source, line: line + 1 });
    });
  }
  return points;
}

/** The inline source map of a built chunk, or undefined when it has none. */
export function inlineSourceMap(code: string): DecodedMap | undefined {
  const match = INLINE_MAP.exec(code);
  return match?.[1] === undefined
    ? undefined
    : readSourceMap(Buffer.from(match[1], 'base64').toString('utf8'), code);
}

const SourceMap = object({
  mappings: text('Mappings', { min: 0, max: 500_000_000 }),
  // The mappings count the sources, so one without a name keeps its place
  sources: array(shownText('SourcePath', { max: 100_000 })),
});

/** The source map `json` of the script `code`, or undefined when it is not one. */
export function readSourceMap(json: string, code: string): DecodedMap | undefined {
  const map = readJson(SourceMap, json);
  if (map === undefined) return undefined;
  return { sources: map.sources, points: decodeMappings(map.mappings, code) };
}
