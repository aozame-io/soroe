/** `moduleMetadata`, `applicationConfig`, `componentWrapperDecorator` and how module metadata is sorted. */
import { describe, expect, spyOn, test } from 'bun:test';

import {
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '../../src/angular/decorators';
import { moduleParts } from '../../src/angular/moduleParts';
import type { StoryContext, StoryFnAngularReturnType } from '../../src/angular/types';
import {
  BrowserModule,
  ButtonComponent,
  CommonModule,
  HighlightDirective,
  LegacyComponent,
  LegacyModule,
  ShoutPipe,
  ngModule,
} from './classes';

const context = { args: { tone: 'warm' } } as unknown as StoryContext;
const story =
  (result: StoryFnAngularReturnType = {}) =>
  (): StoryFnAngularReturnType =>
    result;

describe('moduleMetadata', () => {
  test('adds to what the story has, the story last', () => {
    const A = { provide: 'a', useValue: 1 };
    const B = { provide: 'b', useValue: 2 };
    const out = moduleMetadata({
      imports: [LegacyModule],
      providers: [A],
      declarations: [ShoutPipe],
    })(
      story({ props: { x: 1 }, moduleMetadata: { providers: [B], imports: [CommonModule] } }),
      context,
    );
    expect(out.props).toEqual({ x: 1 });
    expect(out.moduleMetadata).toEqual({
      declarations: [ShoutPipe],
      entryComponents: [],
      imports: [LegacyModule, CommonModule],
      schemas: [],
      providers: [A, B],
    });
  });

  test('nothing given is nothing added', () => {
    const out = moduleMetadata(undefined)(story(), context);
    expect(out.moduleMetadata?.imports).toEqual([]);
  });
});

describe('applicationConfig', () => {
  test('joins the providers, the story last', () => {
    const A = { provide: 'a', useValue: 1 };
    const B = { provide: 'b', useValue: 2 };
    const out = applicationConfig({ providers: [A] })(
      story({ applicationConfig: { providers: [B] } }),
      context,
    );
    expect(out.applicationConfig?.providers).toEqual([A, B]);
    expect(applicationConfig({ providers: [A] })(story(), context).applicationConfig).toEqual({
      providers: [A],
    });
  });
});

describe('componentWrapperDecorator', () => {
  test('a function gets the story as a template', () => {
    const wrap = componentWrapperDecorator((inner) => `<div class="frame">${inner}</div>`);
    expect(wrap(story({ template: '<b>x</b>' }), context).template).toBe(
      '<div class="frame"><b>x</b></div>',
    );
    expect(wrap(story(), context)).toEqual({ template: '<div class="frame"></div>' });
  });

  test('a component is put around the story, with props for it', () => {
    const wrap = componentWrapperDecorator(ButtonComponent, { label: 'Outer' });
    expect(wrap(story({ template: '<b>x</b>', props: { own: 1 } }), context)).toEqual({
      template: '<app-button [label]="label"><b>x</b></app-button>',
      props: { label: 'Outer', own: 1 },
    });
  });

  test('the props may come from the context; the story wins', () => {
    const wrap = componentWrapperDecorator(
      ButtonComponent,
      (c: StoryContext<{ tone: string }>) => ({
        label: c.args.tone,
      }),
    );
    expect(wrap(story({ props: { label: 'Mine' } }), context).props).toEqual({ label: 'Mine' });
  });
});

describe('moduleParts', () => {
  test('a standalone component is imported, CommonModule always', () => {
    expect(moduleParts(undefined, ButtonComponent)).toEqual({
      declarations: [],
      imports: [CommonModule, ButtonComponent],
      providers: [],
      applicationProviders: [],
    });
    expect(moduleParts({}, undefined).imports).toEqual([CommonModule]);
  });

  test('a component of a module is declared unless a module already does', () => {
    expect(moduleParts({ declarations: [ShoutPipe] }, LegacyComponent).declarations).toEqual([
      ShoutPipe,
      LegacyComponent,
    ]);
    const viaModule = moduleParts({ imports: [LegacyModule] }, LegacyComponent);
    expect(viaModule.declarations).toEqual([]);
    expect(viaModule.imports).toEqual([CommonModule, LegacyModule]);
    expect(moduleParts({}, class Plain {}).declarations).toEqual([]);
  });

  test('lists are flattened, without repeats or holes', () => {
    const P = { provide: 'p', useValue: 1 };
    const parts = moduleParts(
      {
        declarations: [[ShoutPipe], ShoutPipe, undefined],
        imports: [[HighlightDirective, [CommonModule]]],
        providers: [[P], P],
      },
      undefined,
    );
    expect(parts.declarations).toEqual([ShoutPipe]);
    expect(parts.imports).toEqual([CommonModule, HighlightDirective]);
    expect(parts.providers).toEqual([P]);
  });

  test('BrowserModule is dropped; a module that brings it gives its providers to the application', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    warn.mockClear();
    const Animations = ngModule({ exports: [BrowserModule], providers: [] }, class Animations {});
    const Deep = ngModule({ imports: [Animations] }, class Deep {});
    const parts = moduleParts({ imports: [BrowserModule, [Deep], LegacyModule, Deep] }, undefined);
    expect(parts.imports).toEqual([CommonModule, LegacyModule]);
    expect(parts.applicationProviders).toHaveLength(1);
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages).toHaveLength(2);
    expect(messages[0]).toContain('"BrowserModule" is not needed');
    expect(messages[1]).toContain('"Deep" brings BrowserModule');
    // told once per module
    moduleParts({ imports: [Deep] }, undefined);
    expect(warn.mock.calls).toHaveLength(2);
    warn.mockRestore();
  });

  test('a forRoot() call in imports is pointed at applicationConfig', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const withProviders = { ngModule: LegacyModule, providers: [] };
    expect(moduleParts({ imports: [withProviders] }, undefined).imports).toEqual([
      CommonModule,
      withProviders,
    ]);
    expect(String(warn.mock.calls.at(-1)?.[0])).toContain('ModuleWithProviders');
    warn.mockRestore();
  });
});
