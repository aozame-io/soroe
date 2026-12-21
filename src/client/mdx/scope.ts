/**
 * The docs page that is currently rendering an MDX file. MDX content is rendered synchronously,
 * so the JSX runtime and the doc blocks find their page here instead of through props.
 */
import type { IndexEntry } from '../../types';
import type { Slugger } from './slugs';

export type Resolved =
  | { kind: 'story'; entry: IndexEntry }
  | { kind: 'csf'; importPath: string; title: string; stories: IndexEntry[] };

export type MdxScope = {
  /** The page's own index entry (title and name of the MDX page). */
  entry: IndexEntry;
  /** `of={...}` → story or CSF file. Without `of`, the attached CSF file (`<Meta of>`). */
  resolve: (of: unknown) => Resolved | undefined;
  attach: (of: unknown) => void;
  story: (entry: IndexEntry, show: { heading?: boolean; source?: boolean }) => HTMLElement;
  argsTable: (entry: IndexEntry) => HTMLElement;
  source: (entry: IndexEntry) => string | undefined;
  /** User components are mounted with the project's renderer once the page is in the DOM. */
  mountComponent: (el: HTMLElement, render: () => unknown) => void;
  /** Heading ids of this page. */
  slugger: Slugger;
  /** Work a block finishes after the render (the page waits for it before its table of contents). */
  pending: (work: Promise<void>) => void;
};

let current: MdxScope | undefined;

export function withScope<T>(scope: MdxScope, render: () => T): T {
  const previous = current;
  current = scope;
  try {
    return render();
  } finally {
    current = previous;
  }
}

export function activeScope(): MdxScope {
  if (current === undefined)
    throw new Error('Doc blocks can only be used inside an MDX docs page.');
  return current;
}
