/**
 * Angular classes for the tests, made with decorator calls: `bun test` compiles this repository's
 * files with standard decorators, which Angular's are not.
 */
// oxlint-disable-next-line import/no-unassigned-import -- JIT コンパイラーを Angular に登録する。@angular/common などより先に読む
import '@angular/compiler';
import {
  Component,
  Directive,
  EventEmitter,
  Input,
  NgModule,
  Output,
  Pipe,
  input,
  model,
  output,
} from '@angular/core';

/** From here, so that the compiler above is loaded first. */
export { CommonModule } from '@angular/common';
export { BrowserModule } from '@angular/platform-browser';

type Meta = Parameters<typeof Component>[0];
type AnyClass = abstract new (...args: never[]) => unknown;

export function component<T extends AnyClass>(meta: Meta, cls: T, members: Members = {}): T {
  decorateMembers(cls, members);
  Reflect.apply(Component(meta), undefined, [cls]);
  return cls;
}

function directive<T extends AnyClass>(
  meta: Parameters<typeof Directive>[0],
  cls: T,
  members: Members = {},
): T {
  decorateMembers(cls, members);
  Reflect.apply(Directive(meta), undefined, [cls]);
  return cls;
}

export function ngModule<T extends AnyClass>(meta: Parameters<typeof NgModule>[0], cls: T): T {
  Reflect.apply(NgModule(meta), undefined, [cls]);
  return cls;
}

function pipe<T extends AnyClass>(name: string, cls: T): T {
  Reflect.apply(Pipe({ name, standalone: false }), undefined, [cls]);
  return cls;
}

/** `{ inputs: ['a', ['b', 'alias']], outputs: ['c'], signals: … }`: what the plugin's decorators say. */
type Members = {
  inputs?: (string | [name: string, alias: string])[];
  outputs?: (string | [name: string, alias: string])[];
  signalInputs?: string[];
  signalOutputs?: string[];
  models?: string[];
};

function decorateMembers(cls: AnyClass, members: Members): void {
  const on = (decorator: unknown, key: string): void => {
    Reflect.apply(decorator as PropertyDecorator, undefined, [cls.prototype, key]);
  };
  (members.inputs ?? []).forEach((entry) => {
    if (typeof entry === 'string') on(Input(), entry);
    else on(Input(entry[1]), entry[0]);
  });
  (members.outputs ?? []).forEach((entry) => {
    if (typeof entry === 'string') on(Output(), entry);
    else on(Output(entry[1]), entry[0]);
  });
  (members.signalInputs ?? []).forEach((name) => {
    on(Input({ isSignal: true, alias: name, required: false } as never), name);
  });
  (members.signalOutputs ?? []).forEach((name) => {
    on(Output(name), name);
  });
  (members.models ?? []).forEach((name) => {
    on(Input({ isSignal: true, alias: name, required: false } as never), name);
    on(Output(`${name}Change`), name);
  });
}

/** `<app-button>` the classic way: decorators on fields. */
export const ButtonComponent = component(
  {
    selector: 'app-button',
    template: '<button (click)="pressed.emit(label)">{{ label }}<ng-content /></button>',
  },
  class ButtonComponent {
    label = 'Button';
    size = 'm';
    pressed = new EventEmitter<string>();
  },
  { inputs: ['label', ['size', 'buttonSize']], outputs: ['pressed'] },
);

/** The same with signals. */
export const SignalComponent = component(
  { selector: 'app-signal', template: '<i (click)="picked.emit(count())">{{ text() }}</i>' },
  class SignalComponent {
    text = input('');
    count = model(0);
    picked = output<number>();
  },
  { signalInputs: ['text'], signalOutputs: ['picked'], models: ['count'] },
);

export const NoSelectorComponent = component(
  { template: 'No selector: {{ name }}' },
  class NoSelectorComponent {
    name = 'x';
  },
);

export const HighlightDirective = directive(
  { selector: '[appHighlight]' },
  class HighlightDirective {
    color = '';
  },
  { inputs: [['color', 'appHighlight']] },
);

export const ShoutPipe = pipe(
  'shout',
  class ShoutPipe {
    transform(value: string): string {
      return value.toUpperCase();
    }
  },
);

/** Declared in a module, as before standalone components. */
export const LegacyComponent = component(
  { selector: 'app-legacy', template: '{{ text | shout }}', standalone: false },
  class LegacyComponent {
    text = '';
  },
  { inputs: ['text'] },
);

export const LegacyModule = ngModule(
  { declarations: [LegacyComponent, ShoutPipe], exports: [LegacyComponent, ShoutPipe] },
  class LegacyModule {},
);
