/** What a drawing to begin with is: a way to draw it, and its words in each language. */
import type { Thing } from '../model';
import type { Home } from '../written/things';
import { writtenThings } from '../written/written';

export type Language = 'en' | 'ja' | 'zh';
export type TemplateKind = 'flows' | 'software' | 'plans';
export type Template = {
  readonly kind: TemplateKind;
  /** The name comes first, then what stands in the drawing. */
  readonly words: Readonly<Record<Language, readonly string[]>>;
  readonly draw: (words: readonly string[], home: Home) => Thing[];
};

/** Names for looks in the texts of Mermaid: soft colors, each with a strong line. */
const LOOKS = `
classDef blue fill:#d6e8fb,stroke:#1f5fbf
classDef green fill:#d8f0dc,stroke:#1e7a3c
classDef yellow fill:#fbf3c0,stroke:#8a6d00
classDef orange fill:#fdeccf,stroke:#b45f06
classDef red fill:#fadcdf,stroke:#c0303d
classDef purple fill:#e6defa,stroke:#6b3fc4`;

const filled = (text: string, words: readonly string[]): string =>
  text.replaceAll(/\$(?<at>\d+)/gu, (_, at: string) => words[Number(at)] ?? '');

/** Drawn from a text in which `$1` is the first word after the name. */
export const fromText =
  (text: string): Template['draw'] =>
  (words, home) =>
    writtenThings(filled(text, words), home);
/** The same of Mermaid, with the names for colors. */
export const fromMermaid = (text: string): Template['draw'] => fromText(text + LOOKS);
