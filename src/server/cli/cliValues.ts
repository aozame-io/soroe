/** The model of the command line's values (docs/DATA.md): `parseArgs` only tells text from flags. */
import { UsageError } from '../../compile/bundler/buildError';
import { Address, Path, Port, Word } from '../../shared/model/names';
import { read } from '../../shared/model/read';
import { text } from '../../shared/model/text';

/** What a value may be, by option. The options with a format of their own are read in cliOptions.ts. */
const MODELS = {
  cwd: Path,
  'config-dir': Path,
  host: Word,
  out: Path,
  'output-dir': Path,
  renderer: Path,
  browser: Path,
  snapshots: Path,
  report: Path,
  'coverage-directory': Path,
  'initial-path': Address,
  'ssl-cert': Path,
  'ssl-key': Path,
  'ssl-ca': Path,
  compare: Address,
  review: Word,
  mcp: Word,
  // Their value may be left out
  changed: text('Word', { min: 0, max: 1000 }),
  'stats-json': text('Path', { min: 0, max: 4096 }),
};

const LIMITS = new Map<unknown, string>([
  [Path, '4,096'],
  [Address, '8,192'],
  [Word, '1,000'],
]);

/** Refuses the command when a value cannot be one, and names the option. */
export function checkValues(values: Readonly<Record<string, unknown>>): void {
  Object.entries(MODELS).forEach(([option, model]) => {
    [values[option] ?? []].flat().forEach((value: unknown) => {
      if (read(model, value) !== undefined) return;
      if (value === '') throw new UsageError(`--${option} needs a value (got an empty one)`);
      throw new UsageError(
        `--${option} takes up to ${LIMITS.get(model) ?? '4,096'} characters (got ${String(String(value).length)})`,
      );
    });
  });
}

/** `--port`. `Number('')` is 0 and `Number('x')` is NaN, so only digits count. */
export function parsePort(value: string): number {
  const port = /^\d+$/u.test(value.trim()) ? read(Port, Number(value)) : undefined;
  if (port === undefined)
    throw new UsageError(`--port takes a whole number from 0 to 65535 (got "${value}")`);
  return port;
}
