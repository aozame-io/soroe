/** The parts of an Office file, and how one names another. */
import { invalid } from './errors';
import { elements, parseXml, type XmlNode } from './xml';
import type { Zip } from './zip';

/** What a part points to: another part by its name in the zip, or an address outside the file. */
export type Relation = { type: string; part?: string; address?: string };

/** A name as one part says it of another, from the root of the zip. */
export function resolvePart(from: string, target: string): string {
  const parts = target.startsWith('/') ? [] : from.split('/').slice(0, -1);
  target.split('/').forEach((step) => {
    if (step === '..') parts.pop();
    else if (step !== '' && step !== '.') parts.push(step);
  });
  return parts.join('/');
}

/** What a part points to, by the ids it uses for it. `''` asks the file itself. */
export async function relationsOf(zip: Zip, part: string): Promise<Map<string, Relation>> {
  const [, folder = '', file = ''] = /^(.*\/)?([^/]*)$/u.exec(part) ?? [];
  const name = `${folder}_rels/${file}.rels`;
  const relations = new Map<string, Relation>();
  if (!zip.has(name)) return relations;
  elements(await parseXml(await zip.text(name)), 'Relationship').forEach(({ attrs }) => {
    const target = attrs['Target'] ?? '';
    // The end of the type is the same in the two editions of the standard
    const type = (attrs['Type'] ?? '').split('/').at(-1) ?? '';
    relations.set(
      attrs['Id'] ?? '',
      attrs['TargetMode'] === 'External'
        ? { type, address: target }
        : { type, part: resolvePart(part, target) },
    );
  });
  return relations;
}

const partOf = (relations: ReadonlyMap<string, Relation>, type: string): string | undefined =>
  relations.values().find((relation) => relation.type === type)?.part;

/** A part next to another, such as the styles of a workbook, or nothing where the file has none. */
export async function besides(
  zip: Zip,
  relations: ReadonlyMap<string, Relation>,
  type: string,
): Promise<XmlNode | undefined> {
  const part = partOf(relations, type);
  return part === undefined || !zip.has(part) ? undefined : parseXml(await zip.text(part));
}

/** The part the file is about: the workbook, or the document. */
export async function mainPart(zip: Zip): Promise<string> {
  const part = partOf(await relationsOf(zip, ''), 'officeDocument');
  if (part === undefined || !zip.has(part)) throw invalid('not a file of Office');
  return part;
}

/** An address of a file as a link, when it is one that a page may have: no `javascript:`, no `file:`. */
export function safeAddress(address: string | undefined): string | undefined {
  if (address === undefined) return undefined;
  try {
    const { protocol, href } = new URL(address);
    return ['http:', 'https:', 'mailto:'].includes(protocol) ? href : undefined;
  } catch {
    // Not a whole address: one beside the file, which is not here
    return undefined;
  }
}
