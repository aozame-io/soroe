/** Reads a table with commas, and the lines before it that say what becomes of it, as diagrams.net has them. */
import { DiagramError } from '../file/error';
import { cannotRead } from './lines';

export type Row = ReadonlyMap<string, string>;
export type Connection = {
  /** The column that names others, with commas between them, and the one that these names are looked up in. */
  readonly from: string;
  readonly to: string;
  /** From those that are named to the one that names them. */
  readonly invert: boolean;
  readonly label: string;
  /** Columns with a text before and after the label. */
  readonly fromLabel: string | undefined;
  readonly toLabel: string | undefined;
  readonly style: string;
};
export type Csv = {
  readonly columns: readonly string[];
  readonly rows: readonly Row[];
  readonly connections: readonly Connection[];
  /** What a line like `# width: 80` says; nothing when it says `-`. */
  readonly said: (key: string) => string | undefined;
  /** `# styles: {"a": "…"}` */
  readonly named: (key: string) => ReadonlyMap<string, string>;
};

const SETTING = /^#\s?(?<key>[a-z]+)\s?:(?<value>.*)$/iu;
const TABLES = new Set(['styles', 'labels', 'vars']);

/** The names and texts of an object of JSON. */
function entriesIn(json: string): Map<string, string> | undefined {
  try {
    const value: unknown = JSON.parse(json);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
    return new Map(Object.entries(value).map(([name, one]) => [name, String(one)]));
  } catch {
    return undefined;
  }
}

function connectionIn(json: string): Connection | undefined {
  const found = entriesIn(json);
  const [from, to] = [found?.get('from'), found?.get('to')];
  if (from === undefined || to === undefined) return undefined;
  return {
    from,
    to,
    invert: found?.get('invert') === 'true',
    label: found?.get('label') ?? '',
    fromLabel: found?.get('fromlabel'),
    toLabel: found?.get('tolabel'),
    style: found?.get('style') ?? '',
  };
}

/** The cells of each line. In quotes there may be separators and line breaks. */
function cellsOf(text: string, separator: string): string[][] {
  const lines: string[][] = [[]];
  let cell = '';
  let isQuoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i] ?? '';
    if (isQuoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else isQuoted = false;
    } else if (char === '"' && cell.trim() === '') {
      cell = '';
      isQuoted = true;
    } else if (char === separator || char === '\n') {
      lines.at(-1)?.push(cell.trim());
      cell = '';
      if (char === '\n') lines.push([]);
    } else cell += char;
  }
  lines.at(-1)?.push(cell.trim());
  return lines.filter((line) => line.some((one) => one !== ''));
}
/** A table that is copied from a spreadsheet has tabs, and some countries write semicolons. */
const separatorIn = (header: string): string =>
  [',', '\t', ';'].find((one) => header.includes(one)) ?? ',';

/** Where the table begins: after the lines with a `#`. */
function headLines(text: string): { head: string[]; body: string } {
  const lines = text.replaceAll('\r', '').split('\n');
  const first = lines.findIndex((line) => line.trim() !== '' && !line.trim().startsWith('#'));
  const end = first === -1 ? lines.length : first;
  return { head: lines.slice(0, end), body: lines.slice(end).join('\n') };
}

/** Whether it is a table: it says what to do with it, or has two rows with as many cells. */
export function isCsv(text: string): boolean {
  const { head, body } = headLines(text);
  if (head.some((line) => SETTING.test(line.trim()))) return true;
  const rows = cellsOf(body, separatorIn(body.split('\n')[0] ?? ''));
  const [names = []] = rows;
  return rows.length > 1 && names.length > 1 && rows.every((row) => row.length === names.length);
}

export function readCsv(text: string): Csv {
  const { head, body } = headLines(text);
  const settings = new Map<string, string>();
  const tables = new Map<string, ReadonlyMap<string, string>>();
  const connections: Connection[] = [];
  for (let i = 0; i < head.length; i += 1) {
    const at = i;
    let line = head[i]?.trim() ?? '';
    if (line.startsWith('##')) continue;
    // A line that ends with a backslash goes on in the next one
    while (line.endsWith('\\') && i + 1 < head.length) {
      i += 1;
      line = line.slice(0, -1) + (head[i]?.trim().replace(/^#\s*/u, '') ?? '');
    }
    const { key = '', value = '' } = SETTING.exec(line)?.groups ?? {};
    const [name, what] = [key.toLowerCase(), value.trim()];
    if (what === '' || what === '-') continue;
    if (name === 'connect') {
      const connection = connectionIn(what);
      if (connection === undefined) throw cannotRead(at + 1, line);
      connections.push(connection);
    } else if (TABLES.has(name)) {
      const table = entriesIn(what);
      if (table === undefined) throw cannotRead(at + 1, line);
      tables.set(name, table);
    } else settings.set(name, what);
  }
  const [columns = [], ...cells] = cellsOf(body, separatorIn(body.split('\n')[0] ?? ''));
  if (cells.length === 0) throw new DiagramError('the table has no rows');
  return {
    columns,
    rows: cells.map((line) => new Map(columns.map((name, i) => [name, line[i] ?? '']))),
    connections,
    said: (key) => settings.get(key),
    named: (key) => tables.get(key) ?? new Map(),
  };
}
