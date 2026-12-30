/** The template and the docs snippet of a story that has no template of its own. */
import { describe, expect, test } from 'bun:test';

import {
  argsToTemplate,
  computesTemplateFromComponent,
  computesTemplateSourceFromComponent,
  formatPropInTemplate,
  otherProps,
} from '../../src/story/angular/template';
import { ButtonComponent, NoSelectorComponent, SignalComponent, component } from './classes';

const withSelector = (selector: string): unknown =>
  component(
    { selector, template: '' },
    class Any {
      value = 1;
    },
    { inputs: ['value'] },
  );

describe('computesTemplateFromComponent', () => {
  test('binds the args that are inputs and outputs, by their template names', () => {
    const noop = (): void => undefined;
    expect(
      computesTemplateFromComponent(ButtonComponent, {
        label: 'Hi',
        buttonSize: 'l',
        size: 's',
        pressed: noop,
        other: 1,
      }),
    ).toBe(
      '<app-button [label]="label" [buttonSize]="buttonSize" (pressed)="pressed($event)"></app-button>',
    );
    expect(computesTemplateFromComponent(ButtonComponent)).toBe('<app-button></app-button>');
  });

  test('signal inputs and models bind the same way', () => {
    expect(
      computesTemplateFromComponent(SignalComponent, {
        text: 'a',
        count: 1,
        countChange: 0,
        picked: 0,
      }),
    ).toBe(
      '<app-signal [text]="text" [count]="count" (picked)="picked($event)" (countChange)="countChange($event)"></app-signal>',
    );
  });

  test('puts the inner template inside, as written', () => {
    expect(computesTemplateFromComponent(ButtonComponent, {}, `<b>$1 $' $& $<n></b>`)).toBe(
      `<app-button><b>$1 $' $& $<n></b></app-button>`,
    );
  });

  test('selectors other than an element name', () => {
    const template = (selector: string): string =>
      computesTemplateFromComponent(withSelector(selector), { value: 2 }, 'x');
    expect(template('[appCard]')).toBe('<div appCard [value]="value">x</div>');
    expect(template('.card.wide')).toBe('<div class="card wide" [value]="value">x</div>');
    expect(template('button[app-x].big')).toBe(
      '<button app-x class="big" [value]="value">x</button>',
    );
    expect(template('app-a, app-b')).toBe('<app-a [value]="value">x</app-a>');
    expect(template('app-a#main')).toBe('<app-a id="main" [value]="value">x</app-a>');
    expect(template('input[appField]')).toBe('<input appField [value]="value" />');
    expect(template('a[href][target=_blank]')).toBe('<a href target=_blank [value]="value">x</a>');
  });

  test('a component without a selector is put in through an outlet', () => {
    expect(computesTemplateFromComponent(NoSelectorComponent, { name: 'a' })).toBe(
      '<ng-container *ngComponentOutlet="storyComponent"></ng-container>',
    );
  });

  test('says which class is not a component', () => {
    class Plain {}
    expect(() => computesTemplateFromComponent(Plain)).toThrow('Plain is not an Angular component');
  });
});

describe('otherProps', () => {
  test('the args that are neither inputs nor outputs', () => {
    expect(otherProps(ButtonComponent, { label: 'a', size: 's', pressed: 1, extra: 2 })).toEqual([
      'size',
      'extra',
    ]);
  });
});

describe('computesTemplateSourceFromComponent', () => {
  test('writes the values out', () => {
    const noop = (): void => undefined;
    const Many = component({ selector: 'app-many', template: '' }, class Many {}, {
      inputs: ['text', 'count', 'on', 'none', 'missing', 'list', 'data', 'big', 'mark', 'fn'],
      outputs: ['done'],
    });
    const circular: Record<string, unknown> = { name: "it's" };
    circular['self'] = circular;
    expect(
      computesTemplateSourceFromComponent(Many, {
        text: 'Hello',
        count: 3,
        on: false,
        none: null,
        missing: undefined,
        list: [1, 'two'],
        data: circular,
        big: 10n,
        mark: Symbol('m'),
        fn: noop,
        done: noop,
      }),
    ).toBe(
      [
        `<app-many [text]="'Hello'" [count]="3" [on]="false" [none]="null" [missing]="undefined"`,
        `[list]="[1, 'two']" [data]="{name: 'it\\'s', self: '[Circular]'}" [big]="10" [mark]="m"`,
        `[fn]="noop" (done)="done($event)"></app-many>`,
      ].join(' '),
    );
  });

  test('a component without a selector, and what is not a component', () => {
    expect(computesTemplateSourceFromComponent(NoSelectorComponent)).toBe(
      '<ng-container *ngComponentOutlet="NoSelectorComponent"></ng-container>',
    );
    expect(computesTemplateSourceFromComponent(class Plain {})).toBeUndefined();
  });
});

describe('argsToTemplate', () => {
  const noop = (): void => undefined;
  const args = { label: 'a', 'aria-label': 'b', clicked: noop, 'my-event': noop, gone: undefined };

  test('inputs for values, outputs for functions, nothing for undefined', () => {
    expect(argsToTemplate(args)).toBe(
      `[label]="label" [aria-label]="this['aria-label']" (clicked)="clicked($event)" (my-event)="this['my-event']($event)"`,
    );
  });

  test('include wins over exclude', () => {
    expect(argsToTemplate(args, { include: ['label', 'gone'] })).toBe('[label]="label"');
    expect(argsToTemplate(args, { exclude: ['label', 'my-event', 'aria-label'] })).toBe(
      '(clicked)="clicked($event)"',
    );
    expect(argsToTemplate(args, { include: ['clicked'], exclude: ['clicked'] })).toBe(
      '(clicked)="clicked($event)"',
    );
  });

  test('names that dot notation cannot reach', () => {
    expect(formatPropInTemplate('a_b$')).toBe('a_b$');
    expect(formatPropInTemplate('1st')).toBe(`this['1st']`);
  });
});
