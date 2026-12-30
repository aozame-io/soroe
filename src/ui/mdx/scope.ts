/**
 * The docs page that is currently rendering an MDX file. MDX content is rendered synchronously,
 * so the JSX runtime and the doc blocks find their page here instead of through props. React
 * components on the page (Storybook-style custom doc blocks) render again later, outside that
 * call: they find the page that is on screen.
 */
import type { IndexEntry } from '../../shared/types';
import type { TableSettings } from '../preview/argTypesTables';
import type { SectionShow } from '../preview/docs';
import type { Translate } from '../preview/docsTranslate';
import type { SourceInfo, SourceSettings } from '../preview/source';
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
  story: (entry: IndexEntry, show: SectionShow) => HTMLElement;
  argsTable: (entry: IndexEntry, settings: TableSettings) => HTMLElement;
  /** The args table with inputs; an edit renders the story again wherever it is on the page. */
  controls: (entry: IndexEntry, settings: TableSettings) => HTMLElement;
  /** Gives `show` the story's code (as under a `<Canvas>`), and again when its args change. */
  source: (
    entry: IndexEntry,
    props: SourceSettings,
    show: (info: SourceInfo) => void,
  ) => Promise<void>;
  /** User components are mounted with the project's renderer once the page is in the DOM. */
  mountComponent: (el: HTMLElement, render: () => unknown) => void;
  /** Heading ids of this page. */
  slugger: Slugger;
  /** The project's `parameters.docs.translate`. */
  translate: Translate;
  /** Work a block finishes after the render (the page waits for it before its table of contents). */
  pending: (work: Promise<void>) => void;
  /** Storybook's `useOf(of, validTypes)`: what an `of` points to, in Storybook's shape. */
  useOf: (of: unknown, validTypes?: readonly string[]) => unknown;
};

let current: MdxScope | undefined;
let shown: MdxScope | undefined;

/** The page on screen (or none), for components that render after the MDX call returned. */
export function showScope(scope: MdxScope | undefined): void {
  shown = scope;
}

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
  const scope = current ?? shown;
  if (scope === undefined) throw new Error('Doc blocks can only be used inside an MDX docs page.');
  return scope;
}
