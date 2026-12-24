/** Opens an `.xlsx` (or an `.xlsm`, whose macros are never read): its sheets, and what they share. */
import { looksOf, PLAIN, type CellLook } from './cellStyles';
import { themeColors } from './colors';
import { invalid } from './errors';
import { builtIn, formatNumber, formatText, type Formatted } from './formats';
import { besides, mainPart, relationsOf } from './parts';
import { plainText, readSheet, type Cell, type SheetData } from './sheet';
import { elements, inside, numberOf, scanCalmly } from './xml';
import { openZip, type ZipLimits } from './zip';

export type Workbook = {
  /** The names of the sheets, without the hidden ones. */
  sheets: string[];
  /** The one that was open when the file was saved. */
  first: number;
  /** Reads a sheet by its place in `sheets`. The second time, it is there already. */
  sheet: (at: number) => Promise<SheetData>;
  look: (cell: Cell | undefined) => CellLook;
  /** The value of a cell as the file shows it. */
  shown: (cell: Cell | undefined, locale: string) => Formatted;
};

/** The texts that the cells name by number. Those of a large file are not made a tree first. */
async function sharedTexts(xml: string, signal: AbortSignal | undefined): Promise<string[]> {
  const texts: string[] = [];
  let [text, phonetic, reads] = ['', 0, false];
  await scanCalmly(
    xml,
    {
      open(name) {
        if (name === 'si') text = '';
        if (name === 'rPh') phonetic += 1;
        reads = name === 't' && phonetic === 0;
      },
      close(name) {
        if (name === 'si') texts.push(plainText(text));
        if (name === 'rPh') phonetic -= 1;
        reads = false;
      },
      text(part) {
        if (reads) text += part;
      },
    },
    signal,
  );
  return texts;
}

/** More tabs than anyone could look through. */
const MOST_SHEETS = 1000;

const EMPTY: Formatted = { text: '' };

export async function openWorkbook(
  bytes: Uint8Array<ArrayBuffer>,
  { signal, limits }: { signal?: AbortSignal; limits?: ZipLimits } = {},
): Promise<Workbook> {
  const zip = openZip(bytes, limits);
  const main = await mainPart(zip);
  const relations = await relationsOf(zip, main);
  const book = await besides(zip, await relationsOf(zip, ''), 'officeDocument');
  if (book?.name !== 'workbook') throw invalid('not a workbook');
  const theme = themeColors(await besides(zip, relations, 'theme'));
  const looks = looksOf(await besides(zip, relations, 'styles'), theme);
  const texts = relations.values().find(({ type }) => type === 'sharedStrings')?.part;
  const shared =
    texts === undefined || !zip.has(texts) ? [] : await sharedTexts(await zip.text(texts), signal);

  const listed = elements(inside(book, 'sheets'), 'sheet');
  // Sheets that are only a chart have nothing to show here
  const known = listed.flatMap((sheet, place) => {
    const relation = relations.get(sheet.attrs['id'] ?? '');
    return relation?.type === 'worksheet' && relation.part !== undefined
      ? [
          {
            place,
            name: sheet.attrs['name'] ?? '',
            part: relation.part,
            state: sheet.attrs['state'],
          },
        ]
      : [];
  });
  const open = known.filter(({ state }) => state === undefined || state === 'visible');
  const sheets = (open.length === 0 ? known : open).slice(0, MOST_SHEETS);
  if (sheets.length === 0) throw invalid('no sheets');
  const active = numberOf(inside(book, 'bookViews', 'workbookView')?.attrs['activeTab']) ?? 0;
  const from1904 = ['1', 'true'].includes(inside(book, 'workbookPr')?.attrs['date1904'] ?? '');
  const read = new Map<number, Promise<SheetData>>();

  const readAt = async (at: number): Promise<SheetData> => {
    const part = sheets[at]?.part;
    if (part === undefined) throw invalid(`no sheet ${at}`);
    const [xml, points] = await Promise.all([zip.text(part), relationsOf(zip, part)]);
    return readSheet(xml, { shared, looks, relations: points, signal });
  };
  const lookOf = (cell: Cell | undefined): CellLook => looks[cell?.look ?? 0] ?? PLAIN;

  return {
    sheets: sheets.map(({ name }) => name),
    first: Math.max(
      0,
      sheets.findIndex(({ place }) => place === active),
    ),
    sheet(at) {
      const found = read.get(at) ?? readAt(at);
      read.set(at, found);
      return found;
    },
    look: lookOf,
    shown(cell, locale) {
      if (cell?.value === undefined) return EMPTY;
      const { format } = lookOf(cell);
      const code = typeof format === 'number' ? builtIn(format, locale) : format;
      if (typeof cell.value === 'number')
        return formatNumber(cell.value, code, { locale, from1904 });
      if (typeof cell.value === 'boolean') return { text: cell.value ? 'TRUE' : 'FALSE' };
      return formatText(cell.value, code);
    },
  };
}
