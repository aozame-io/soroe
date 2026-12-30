/** The arg types read from an Angular component's source. */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { angularDocgen, angularInfo } from '../../src/compile/angular/docgen';
import { angularClasses } from '../../src/compile/angular/jit';
import type { ArgType } from '../../src/shared/types';

// Written before the tests are collected: the rows below are read while the file loads
const dir = await mkdtemp(join(tmpdir(), 'soroe-angular-docgen-'));
await Bun.write(
  join(dir, 'base.ts'),
  [
    `import { Directive, Input } from '@angular/core';`,
    `export type Tone = 'calm' | 'loud';`,
    `export enum Level { Low = 'low', High = 'high' }`,
    `@Directive()`,
    `export abstract class Base {`,
    `  /** From the base. */`,
    `  @Input() tone: Tone = 'calm';`,
    `  @Input() label = 'base';`,
    `  baseOnly = 1;`,
    `}`,
  ].join('\n'),
);
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

/** The rows of the first class of `body` (a file next to base.ts), as `name: [category, type, …]`. */
function rows(source: string): Record<string, ArgType> {
  const path = join(dir, 'x.component.ts');
  const [cls] = angularClasses(source);
  if (cls === undefined) throw new Error('no class');
  return angularInfo(cls, { path, src: source, depth: 0 })?.argTypes ?? {};
}

const component = (body: string, head = 'export class X'): string =>
  `import { Base, Level, type Tone } from './base';\n@Component({ selector: 'x', template: '📝' })\n${head} {\n${body}\n}\n`;

const brief = (row: ArgType | undefined): unknown[] => [
  row?.table?.category,
  typeof row?.type === 'object' ? row.type.name : row?.type,
  row?.table?.type?.summary,
  row?.table?.defaultValue?.summary,
];

describe('decorated members', () => {
  const found = rows(
    component(
      [
        `  /** The text. */`,
        `  @Input() label = 'Hi';`,
        `  @Input({ required: true, alias: 'count' }) total!: number;`,
        `  @Input('shown') visible = true;`,
        `  @Input() tone: Tone = 'calm';`,
        `  @Input() level = Level.High;`,
        `  @Input() level2: Level;`,
        `  @Input() set width(value: number) {}`,
        `  /**`,
        `   * A date.`,
        `   * @default today`,
        `   */`,
        `  @Input() when?: Date;`,
        `  @Input() nothing = undefined;`,
        `  @Output() picked = new EventEmitter<string>();`,
        `  @Output('closed') done: EventEmitter<void>;`,
        `  @Output() plain = new EventEmitter();`,
        `  @ViewChild('box') box!: ElementRef;`,
        `  @ContentChildren(Item) items;`,
        `  @HostBinding('class.on') on = false;`,
      ].join('\n'),
    ),
  );

  test('inputs: type, default, alias, required', () => {
    expect(brief(found['label'])).toEqual(['inputs', 'string', 'string', 'Hi']);
    expect(found['label']?.description).toBe('The text.');
    expect(brief(found['count'])).toEqual(['inputs', 'number', 'number', undefined]);
    expect(found['count']?.type).toMatchObject({ required: true });
    expect(found['total']).toBeUndefined();
    expect(brief(found['shown'])).toEqual(['inputs', 'boolean', 'boolean', 'true']);
    expect(brief(found['width'])).toEqual(['inputs', 'number', 'number', undefined]);
    expect(brief(found['when'])).toEqual(['inputs', 'other', 'Date', 'today']);
    expect(brief(found['nothing'])[3]).toBeUndefined();
  });

  test('a union behind an alias and an enum give their values', () => {
    expect(brief(found['tone'])).toEqual(['inputs', 'enum', 'Tone', 'calm']);
    expect(found['tone']?.type).toMatchObject({ value: ['calm', 'loud'] });
    expect(found['level2']?.type).toMatchObject({ name: 'enum', value: ['low', 'high'] });
  });

  test('outputs are actions without a control', () => {
    expect(brief(found['picked'])).toEqual(['outputs', 'other', 'EventEmitter<string>', undefined]);
    expect(found['picked']).toMatchObject({ action: 'picked', control: false });
    expect(brief(found['closed'])[2]).toBe('EventEmitter<void>');
    expect(brief(found['plain'])[2]).toBe('EventEmitter<void>');
  });

  test('queries and other members', () => {
    expect(brief(found['box'])).toEqual(['view child', 'other', 'ElementRef', undefined]);
    expect(brief(found['items'])).toEqual(['content children', 'other', 'unknown', undefined]);
    expect(brief(found['on'])).toEqual(['properties', 'boolean', 'boolean', 'false']);
  });

  test("the rows come by category, in Compodoc's order", () => {
    const categories = Object.values(found).map((r) => r.table?.category);
    expect([...new Set(categories)]).toEqual([
      'properties',
      'inputs',
      'outputs',
      'view child',
      'content children',
    ]);
  });
});

describe('signal members', () => {
  const found = rows(
    component(
      [
        `  size = input<'s' | 'm'>('m');`,
        `  text = input.required<string>({ alias: 'label' });`,
        `  step = input(1);`,
        `  value = model(0);`,
        `  open = model<boolean>();`,
        `  changed = output<number>();`,
        `  left = output({ alias: 'gone' });`,
        `  ticks = outputFromObservable(this.t$);`,
        `  box = viewChild<ElementRef>('box');`,
        `  rows = contentChildren(Row);`,
      ].join('\n'),
    ),
  );

  test('inputs and models', () => {
    expect(brief(found['size'])).toEqual(['inputs', 'enum', `"s" | "m"`, 'm']);
    expect(brief(found['label'])).toEqual(['inputs', 'string', 'string', undefined]);
    expect(found['label']?.type).toMatchObject({ required: true });
    expect(brief(found['step'])).toEqual(['inputs', 'number', 'number', '1']);
    expect(brief(found['value'])).toEqual(['inputs', 'number', 'number', '0']);
    expect(brief(found['valueChange'])).toEqual([
      'outputs',
      'other',
      '(e: number) => void',
      undefined,
    ]);
    expect(brief(found['openChange'])[2]).toBe('(e: boolean) => void');
  });

  test('outputs and queries', () => {
    expect(brief(found['changed'])[2]).toBe('OutputEmitterRef<number>');
    expect(brief(found['gone'])[2]).toBe('OutputEmitterRef<void>');
    expect(found['gone']?.action).toBe('gone');
    expect(brief(found['ticks'])[0]).toBe('outputs');
    expect(brief(found['box'])[0]).toBe('view child');
    expect(brief(found['rows'])[0]).toBe('content children');
  });
});

describe('what is and is not a row', () => {
  const found = rows(
    component(
      [
        `  title = 'x';`,
        `  untyped;`,
        `  made = new Map<string, number>();`,
        `  private secret = 1;`,
        `  protected inner = 1;`,
        `  static shared = 1;`,
        `  #hidden = 1;`,
        `  /** @ignore */`,
        `  skipped = 1;`,
        `  constructor(private readonly http: Http) {}`,
        `  ngOnInit(): void {}`,
        `  /** Adds. */`,
        `  add(a: number,\n    b = 2): number { return a + b; }`,
        `  reset() {}`,
        `  get full(): string { return ''; }`,
        `  set full(value: string) {}`,
        `  @Input() get wide() { return this.w; }`,
        `  set wide(v: boolean) { this.w = v; }`,
        `  set late(v: number) {}`,
        `  @Input() set late2(v: number) {}`,
        `  get late2(): number { return 1; }`,
      ].join('\n'),
    ),
  );

  test('public fields and methods are; private, static, ignored and lifecycle members are not', () => {
    expect(Object.keys(found)).toEqual([
      'title',
      'untyped',
      'made',
      'full',
      'late',
      'wide',
      'late2',
      'add',
      'reset',
    ]);
    expect(brief(found['made'])).toEqual([
      'properties',
      'other',
      'Map<string, number>',
      'new Map<string, number>()',
    ]);
    expect(brief(found['untyped'])).toEqual(['properties', 'other', undefined, undefined]);
    expect(brief(found['add'])).toEqual([
      'methods',
      'other',
      '(a: number, b = 2) => number',
      undefined,
    ]);
    expect(found['add']).toMatchObject({ description: 'Adds.', control: false });
    expect(brief(found['reset'])[2]).toBe('() => void');
  });

  test('a getter and a setter are one row: the one with @Input, typed by either', () => {
    expect(brief(found['full'])).toEqual(['properties', 'string', 'string', undefined]);
    expect(brief(found['late'])).toEqual(['properties', 'number', 'number', undefined]);
    expect(brief(found['wide'])).toEqual(['inputs', 'boolean', 'boolean', undefined]);
    expect(brief(found['late2'])).toEqual(['inputs', 'number', 'number', undefined]);
  });
});

describe('base classes', () => {
  test("members of a base class in the project come first; the class's own win", () => {
    const found = rows(
      component(
        `  @Input() label = 'own';\n  own = 1;`,
        'export class X<T extends object> extends Base implements OnInit',
      ),
    );
    expect(Object.keys(found)).toEqual(['baseOnly', 'own', 'tone', 'label']);
    expect(found['tone']?.description).toBe('From the base.');
    expect(brief(found['label'])[3]).toBe('own');
  });

  test('a base class that is not found adds nothing', () => {
    expect(Object.keys(rows(component(`  a = 1;`, 'class X extends Missing')))).toEqual(['a']);
  });
});

describe('angularDocgen', () => {
  test('hangs the docgen on components and directives that have something to say', () => {
    const source = [
      `/** Shows a thing. */`,
      `@Component({ template: '' })`,
      `export class Shown {}`,
      `@Directive({ selector: '[d]' })`,
      `class Marked { @Input() d = 1; }`,
      `@Component({ template: '' })`,
      `class Empty {}`,
      `@Pipe({ name: 'p' })`,
      `class P { transform(v: string) { return v; } }`,
    ].join('\n');
    const code = angularDocgen(source, join(dir, 'y.ts'), angularClasses(source));
    const lines = code.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toStartWith(
      'Shown.__docgenInfo = {"displayName":"Shown","description":"Shows a thing.","argTypes":{}};',
    );
    expect(lines[1]).toStartWith('Marked.__docgenInfo = {"displayName":"Marked","description":""');
  });
});
