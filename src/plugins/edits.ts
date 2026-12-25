/** Changes to a module's text by the positions of its syntax tree (./ast.ts). */
import type { Node, Span } from './ast';

/** Changes to a module's text, made by positions of its tree. */
export class Edits {
  readonly code: string;
  readonly #edits: (Span & { text: string })[] = [];
  readonly #added: string[] = [];

  constructor(code: string) {
    this.code = code;
  }

  get changed(): boolean {
    return this.#edits.length > 0 || this.#added.length > 0;
  }

  source(span: Span): string {
    return this.code.slice(span.start, span.end);
  }

  /** True for what lies in a part that was taken out or replaced. */
  isGone(span: Span): boolean {
    return this.#edits.some((e) => e.start <= span.start && span.end <= e.end && e.end > e.start);
  }

  replace(span: Span, text: string): void {
    this.#edits.push({ ...span, text });
  }

  remove(span: Span): void {
    if (span.end > span.start) this.replace(span, '');
  }

  insert(at: number, text: string): void {
    this.#edits.push({ start: at, end: at, text });
  }

  /** Statements for the end of the module (imports are hoisted). */
  append(statement: string): void {
    this.#added.push(statement);
  }

  toString(): string {
    // An edit inside a part that a later edit took out goes with it
    const kept = this.#edits.filter(
      (e) =>
        !this.#edits.some(
          (o) =>
            o !== e && o.start <= e.start && e.end <= o.end && o.end - o.start > e.end - e.start,
        ),
    );
    const out = kept
      .toSorted((a, b) => b.start - a.start || b.end - a.end)
      .reduce(
        (code, { start, end, text }) => code.slice(0, start) + text + code.slice(end),
        this.code,
      );
    return this.#added.length === 0 ? out : `${out}\n;${this.#added.join('\n')}\n`;
  }
}

/** One item of a list with the comma that goes with it. */
export function listItem(items: readonly Node[], item: Node): Span {
  const index = items.indexOf(item);
  const next = items[index + 1];
  const previous = items[index - 1];
  if (next !== undefined) return { start: item.start, end: next.start };
  return previous === undefined ? item : { start: previous.end, end: item.end };
}
