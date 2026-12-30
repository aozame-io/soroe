/** What the renderer reads off Angular classes at run time. */
import { describe, expect, test } from 'bun:test';

import {
  className,
  componentMetadata,
  inputsOutputs,
  isComponent,
  isDeclarable,
  isDeclared,
  isStandalone,
} from '../../src/story/angular/analyze';
import {
  BrowserModule,
  ButtonComponent,
  HighlightDirective,
  LegacyComponent,
  LegacyModule,
  ShoutPipe,
  SignalComponent,
  component,
  ngModule,
} from './classes';

class Plain {}

describe('kinds of classes', () => {
  test('a component, a directive, a pipe, and what is none of them', () => {
    expect(isComponent(ButtonComponent)).toBe(true);
    expect(isComponent(HighlightDirective)).toBe(false);
    expect(isComponent('app-button')).toBe(false);
    expect(isDeclarable(HighlightDirective)).toBe(true);
    expect(isDeclarable(ShoutPipe)).toBe(true);
    expect(isDeclarable(LegacyModule)).toBe(false);
    expect(isDeclarable(Plain)).toBe(false);
    expect(componentMetadata(ButtonComponent)?.selector).toBe('app-button');
    expect(componentMetadata(Plain)).toBeUndefined();
  });

  test('standalone is the default', () => {
    expect(isStandalone(ButtonComponent)).toBe(true);
    expect(isStandalone(HighlightDirective)).toBe(true);
    expect(isStandalone(LegacyComponent)).toBe(false);
    expect(isStandalone(ShoutPipe)).toBe(false);
    expect(isStandalone(undefined)).toBe(false);
  });

  test('the metadata of a subclass wins over its base', () => {
    const Sub = component(
      { selector: 'app-sub', template: '', standalone: false },
      class Sub extends ButtonComponent {},
    );
    expect(componentMetadata(Sub)?.selector).toBe('app-sub');
    expect(isStandalone(Sub)).toBe(false);
  });

  test('names a class for a message', () => {
    expect(className(ButtonComponent)).toBe('ButtonComponent');
    expect(className(undefined)).toBe('The component');
    expect(className(() => 1)).toBe('The component');
  });
});

describe('isDeclared', () => {
  test('looks in declarations and in the modules that are imported', () => {
    const Outer = ngModule({ imports: [LegacyModule] }, class Outer {});
    expect(isDeclared(LegacyComponent, [[LegacyComponent]], [])).toBe(true);
    expect(isDeclared(LegacyComponent, [], [LegacyModule])).toBe(true);
    expect(isDeclared(LegacyComponent, undefined, [[Outer]])).toBe(true);
    expect(isDeclared(LegacyComponent, [], [{ ngModule: LegacyModule, providers: [] }])).toBe(true);
    expect(isDeclared(LegacyComponent, [], [BrowserModule, ButtonComponent])).toBe(false);
    expect(isDeclared(LegacyComponent, undefined, undefined)).toBe(false);
  });
});

describe('inputsOutputs', () => {
  const names = (type: unknown): { inputs: string[]; outputs: string[] } => {
    const found = inputsOutputs(type);
    return {
      inputs: found.inputs.map((b) => `${b.propName}:${b.templateName}`).toSorted(),
      outputs: found.outputs.map((b) => `${b.propName}:${b.templateName}`).toSorted(),
    };
  };

  test('decorated fields, with their aliases', () => {
    expect(names(ButtonComponent)).toEqual({
      inputs: ['label:label', 'size:buttonSize'],
      outputs: ['pressed:pressed'],
    });
  });

  test('signal inputs, outputs and models', () => {
    expect(names(SignalComponent)).toEqual({
      inputs: ['count:count', 'text:text'],
      outputs: ['count:countChange', 'picked:picked'],
    });
  });

  test('the lists in @Component, and those of host directives', () => {
    const Listed = component(
      {
        selector: 'app-listed',
        template: '',
        inputs: ['a', { name: 'b', alias: 'bee' }, { name: 'c' }],
        outputs: ['done'],
        hostDirectives: [
          { directive: HighlightDirective, inputs: ['appHighlight: tint'], outputs: [] },
        ],
      },
      class Listed {
        a = 1;
        b = 2;
        c = 3;
        done = undefined;
      },
    );
    const found = names(Listed);
    expect(found.inputs).toContain('a:a');
    expect(found.inputs).toContain('b:bee');
    expect(found.inputs).toContain('c:c');
    expect(found.inputs).toContain('tint:tint');
    expect(found.outputs).toEqual(['done:done']);
  });

  test('inherited ones come along', () => {
    const Sub = component(
      { selector: 'app-sub2', template: '' },
      class Sub2 extends ButtonComponent {},
    );
    expect(names(Sub).inputs).toEqual(['label:label', 'size:buttonSize']);
  });

  test('nothing for what is not a class or not a component', () => {
    expect(inputsOutputs('x')).toEqual({ inputs: [], outputs: [] });
    expect(inputsOutputs(Plain)).toEqual({ inputs: [], outputs: [] });
  });
});
