/**
 * The Office files of the viewers' stories, written here part by part: no file of anyone else's is shown.
 * They hold only what the stories need; Excel and Word open them too.
 */
import { zipOf } from './zip';

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const SHEETS = `xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${OFFICE}"`;
const WORDS = `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${OFFICE}"`;

export const escapeXml = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

type Link = { id: string; type: string; target: string; outside?: boolean };

const relations = (links: readonly Link[]): string =>
  `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${links
    .map(
      ({ id, type, target, outside = false }) =>
        `<Relationship Id="${id}" Type="${OFFICE}/${type}" Target="${escapeXml(target)}"${outside ? ' TargetMode="External"' : ''}/>`,
    )
    .join('')}</Relationships>`;

const types = (parts: Readonly<Record<string, string>>): string =>
  `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${Object.entries(
    parts,
  )
    .map(
      ([name, type]) =>
        `<Override PartName="/${name}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`,
    )
    .join('')}</Types>`;

export type SampleSheet = {
  name: string;
  /** What is inside `<worksheet>`. */
  xml: string;
  links?: readonly Link[];
  isHidden?: boolean;
};

export type SampleBook = {
  sheets: readonly SampleSheet[];
  /** What is inside `<styleSheet>`. */
  styles?: string;
  shared?: readonly string[];
};

const path = (at: number): string => `worksheets/sheet${at + 1}.xml`;

export function sampleXlsx({ sheets, styles = '', shared }: SampleBook): Uint8Array<ArrayBuffer> {
  const files: Record<string, string> = {
    '[Content_Types].xml': types({
      'xl/workbook.xml': 'spreadsheetml.sheet.main',
      'xl/styles.xml': 'spreadsheetml.styles',
      ...(shared === undefined ? {} : { 'xl/sharedStrings.xml': 'spreadsheetml.sharedStrings' }),
      ...Object.fromEntries(sheets.map((_, at) => [`xl/${path(at)}`, 'spreadsheetml.worksheet'])),
    }),
    '_rels/.rels': relations([{ id: 'r1', type: 'officeDocument', target: 'xl/workbook.xml' }]),
    'xl/workbook.xml': `${HEAD}<workbook ${SHEETS}><sheets>${sheets
      .map(
        ({ name, isHidden = false }, at) =>
          `<sheet name="${escapeXml(name)}" sheetId="${at + 1}"${isHidden ? ' state="hidden"' : ''} r:id="s${at + 1}"/>`,
      )
      .join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relations([
      ...sheets.map((_, at) => ({ id: `s${at + 1}`, type: 'worksheet', target: path(at) })),
      { id: 'styles', type: 'styles', target: 'styles.xml' },
      ...(shared === undefined
        ? []
        : [{ id: 'texts', type: 'sharedStrings', target: 'sharedStrings.xml' }]),
    ]),
    'xl/styles.xml': `${HEAD}<styleSheet ${SHEETS}>${styles}</styleSheet>`,
  };
  if (shared !== undefined)
    files['xl/sharedStrings.xml'] =
      `${HEAD}<sst ${SHEETS}>${shared.map((text) => `<si>${text}</si>`).join('')}</sst>`;
  for (const [at, { xml, links = [] }] of sheets.entries()) {
    files[`xl/${path(at)}`] = `${HEAD}<worksheet ${SHEETS}>${xml}</worksheet>`;
    if (links.length > 0) files[`xl/worksheets/_rels/sheet${at + 1}.xml.rels`] = relations(links);
  }
  return zipOf(files);
}

export type SampleDocument = {
  /** What is inside `<w:body>`. */
  body: string;
  styles?: string;
  numbering?: string;
  footnotes?: string;
  links?: readonly Link[];
  media?: Readonly<Record<string, Uint8Array>>;
};

export function sampleDocx(document: SampleDocument): Uint8Array<ArrayBuffer> {
  const { body, styles = '', numbering = '', footnotes = '', links = [], media = {} } = document;
  return zipOf({
    '[Content_Types].xml': types({
      'word/document.xml': 'wordprocessingml.document.main',
      'word/styles.xml': 'wordprocessingml.styles',
      'word/numbering.xml': 'wordprocessingml.numbering',
      'word/footnotes.xml': 'wordprocessingml.footnotes',
    }),
    '_rels/.rels': relations([{ id: 'r1', type: 'officeDocument', target: 'word/document.xml' }]),
    'word/document.xml': `${HEAD}<w:document ${WORDS} xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}</w:body></w:document>`,
    'word/_rels/document.xml.rels': relations([
      { id: 'styles', type: 'styles', target: 'styles.xml' },
      { id: 'numbering', type: 'numbering', target: 'numbering.xml' },
      { id: 'footnotes', type: 'footnotes', target: 'footnotes.xml' },
      ...links,
    ]),
    'word/styles.xml': `${HEAD}<w:styles ${WORDS}>${styles}</w:styles>`,
    'word/numbering.xml': `${HEAD}<w:numbering ${WORDS}>${numbering}</w:numbering>`,
    'word/footnotes.xml': `${HEAD}<w:footnotes ${WORDS}>${footnotes}</w:footnotes>`,
    ...Object.fromEntries(
      Object.entries(media).map(([name, bytes]) => [`word/media/${name}`, bytes]),
    ),
  });
}
