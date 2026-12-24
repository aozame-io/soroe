/** The tables of a database, from the statements that make them (`CREATE TABLE`), and the keys between them. */
import { DiagramError } from '../file/error';
import { fieldRow } from './entities';
import { drafting, type Sketch } from './sketch';

const TOKENS =
  /--[^\n]*|\/\*[\s\S]*?\*\/|(?<token>'(?:[^']|'')*'|"[^"]*"|`[^`]*`|\[[^\]\s][^\]]*\]|[\p{L}_#@$][\p{L}\p{N}_#@$]*|\d+(?:\.\d+)?|[^\s])/gu;
const tokensOf = (text: string): string[] =>
  [...text.matchAll(TOKENS)].flatMap(({ groups }) => groups?.['token'] ?? []);
const upper = (token: string | undefined): string => token?.toUpperCase() ?? '';
const bareName = (token: string): string =>
  token.replace(/^(?:"(?<a>.*)"|`(?<b>.*)`|\[(?<c>.*)\])$/u, '$<a>$<b>$<c>');

/** What ends the type of a column. */
const AFTER_TYPE = new Set(
  'NOT NULL DEFAULT PRIMARY UNIQUE REFERENCES CHECK CONSTRAINT COLLATE GENERATED AS AUTO_INCREMENT AUTOINCREMENT IDENTITY ON COMMENT CHARACTER ENCODE KEY'.split(
    ' ',
  ),
);
/** What begins an entry of a table that is no column. */
const NO_COLUMN = new Set('KEY INDEX CHECK EXCLUDE LIKE FULLTEXT SPATIAL PERIOD'.split(' '));

type Column = { name: string; type: string; isNeeded: boolean; readonly keys: Set<string> };
type Table = { name: string; columns: Column[] };
type Reference = { from: string; to: string; columns: readonly string[] };

/** The parts between commas, not looking into brackets. */
function split(tokens: readonly string[]): string[][] {
  const parts: string[][] = [[]];
  let depth = 0;
  for (const token of tokens) {
    if (token === '(') depth += 1;
    if (token === ')') depth -= 1;
    if (token === ',' && depth === 0) parts.push([]);
    else parts.at(-1)?.push(token);
  }
  return parts;
}
/** What stands in the brackets that open at a token, and where they close. */
function inBrackets(tokens: readonly string[], at: number): { inner: string[]; end: number } {
  let depth = 0;
  for (let i = at; i < tokens.length; i += 1) {
    if (tokens[i] === '(') depth += 1;
    if (tokens[i] === ')') depth -= 1;
    if (depth === 0) return { inner: tokens.slice(at + 1, i), end: i + 1 };
  }
  return { inner: tokens.slice(at + 1), end: tokens.length };
}
/** `shop.orders`, from a token on. */
function nameAt(tokens: readonly string[], at: number): { name: string; end: number } {
  let end = at + 1;
  const parts = [bareName(tokens[at] ?? '')];
  while (tokens[end] === '.' && tokens[end + 1] !== undefined) {
    parts.push(bareName(tokens[end + 1] ?? ''));
    end += 2;
  }
  return { name: parts.join('.'), end };
}
const namesIn = (tokens: readonly string[]): string[] =>
  split(tokens).flatMap(([name]) => (name === undefined ? [] : [bareName(name)]));
const after = (tokens: readonly string[], ...words: readonly string[]): number => {
  const at = tokens.findIndex((_, i) => words.every((word, k) => upper(tokens[i + k]) === word));
  return at === -1 ? -1 : at + words.length;
};
const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/** A key that is told apart from the columns. `false` when the entry is none. */
function readKey(table: Table, tokens: readonly string[], references: Reference[]): boolean {
  const mark = (names: readonly string[], key: string): void => {
    for (const column of table.columns)
      if (names.some((name) => sameName(name, column.name))) column.keys.add(key);
  };
  const columnsFrom = (at: number): string[] => {
    const open = tokens.indexOf('(', at);
    return open === -1 ? [] : namesIn(inBrackets(tokens, open).inner);
  };
  const foreign = after(tokens, 'FOREIGN', 'KEY');
  if (foreign >= 0) {
    const columns = columnsFrom(foreign);
    const to = after(tokens, 'REFERENCES');
    if (to >= 0) references.push({ from: table.name, to: nameAt(tokens, to).name, columns });
    mark(columns, 'FK');
    return true;
  }
  const primary = after(tokens, 'PRIMARY', 'KEY');
  if (primary >= 0) mark(columnsFrom(primary), 'PK');
  else if (upper(tokens[0]) === 'UNIQUE') mark(columnsFrom(0), 'UK');
  else return NO_COLUMN.has(upper(tokens[0]));
  return true;
}

function readColumn(tokens: readonly string[], table: Table, references: Reference[]): void {
  const name = bareName(tokens[0] ?? '');
  const last = tokens.findIndex((token, i) => i > 0 && AFTER_TYPE.has(upper(token)));
  const type = tokens.slice(1, last === -1 ? undefined : last).join(' ');
  const keys = new Set<string>();
  if (after(tokens, 'PRIMARY', 'KEY') >= 0) keys.add('PK');
  if (after(tokens, 'UNIQUE') >= 0) keys.add('UK');
  const to = after(tokens, 'REFERENCES');
  if (to >= 0) {
    keys.add('FK');
    references.push({ from: table.name, to: nameAt(tokens, to).name, columns: [name] });
  }
  table.columns.push({
    name,
    type: type.replaceAll(/ ?(?<sign>[(),]) ?/gu, '$<sign>').replaceAll(',', ', '),
    isNeeded: after(tokens, 'NOT', 'NULL') >= 0,
    keys,
  });
}

function readTable(statement: readonly string[], references: Reference[]): Table | undefined {
  let at = after(statement, 'TABLE');
  if (upper(statement[0]) !== 'CREATE' || at < 0) return undefined;
  if (upper(statement[at]) === 'IF') at += 3;
  const { name, end } = nameAt(statement, at);
  const table: Table = { name, columns: [] };
  if (statement[end] !== '(') return undefined;
  const keys: string[][] = [];
  for (const entry of split(inBrackets(statement, end).inner)) {
    const isNamed = upper(entry[0]) === 'CONSTRAINT';
    const rest = isNamed ? entry.slice(2) : entry;
    const first = upper(rest[0]);
    if (rest.length === 0) continue;
    // A column may be called `key` or `index` as well: then a type follows
    if (isNamed || ['PRIMARY', 'FOREIGN', 'UNIQUE'].includes(first) || NO_COLUMN.has(first))
      keys.push(rest);
    else readColumn(rest, table, references);
  }
  for (const key of keys) readKey(table, key, references);
  return table;
}

export const isSql = (text: string): boolean => /\bCREATE\s+(?:\w+\s+){0,3}TABLE\b/iu.test(text);

export function readSql(text: string): Sketch {
  const statements: string[][] = [[]];
  for (const token of tokensOf(text))
    if (token === ';' || upper(token) === 'GO') statements.push([]);
    else statements.at(-1)?.push(token);
  const references: Reference[] = [];
  const tables = statements.flatMap((statement) => readTable(statement, references) ?? []);
  if (tables.length === 0) throw new DiagramError('there is no CREATE TABLE in the text');

  const find = (name: string): Table | undefined =>
    tables.find((table) => sameName(table.name, name)) ??
    // Without the name of the schema on one of the sides
    tables.find((table) =>
      sameName(table.name.split('.').at(-1) ?? '', name.split('.').at(-1) ?? ''),
    );
  for (const statement of statements) {
    if (upper(statement[0]) !== 'ALTER' || upper(statement[1]) !== 'TABLE') continue;
    let at = 2;
    while (['ONLY', 'IF', 'EXISTS'].includes(upper(statement[at]))) at += 1;
    const { name, end } = nameAt(statement, at);
    const table = find(name);
    if (table !== undefined)
      for (const entry of split(statement.slice(end))) readKey(table, entry, references);
  }

  const draft = drafting();
  for (const { name, columns } of tables)
    draft.node(name, {
      shape: 'swimlane',
      rows:
        columns.length === 0
          ? []
          : [columns.map((one) => fieldRow(one.name, one.type, [...one.keys]))],
    });
  for (const { from, to, columns } of references) {
    const [child, parent] = [find(from), find(to)];
    if (child === undefined || parent === undefined) continue;
    const own = child.columns.filter((one) => columns.some((name) => sameName(name, one.name)));
    const isNeeded = own.every((one) => one.isNeeded || one.keys.has('PK'));
    const isOnly =
      own.length === 1 && own.every((one) => one.keys.has('UK') || isAlone(child, one));
    draft.edges.push({
      from: parent.name,
      to: child.name,
      label: '',
      start: isNeeded ? 'ERmandOne' : 'ERzeroToOne',
      end: isOnly ? 'ERzeroToOne' : 'ERzeroToMany',
    });
  }
  return draft.finish();
}
/** Whether the column is the whole of the key of its table. */
const isAlone = (table: Table, column: Column): boolean =>
  column.keys.has('PK') && table.columns.filter((one) => one.keys.has('PK')).length === 1;
