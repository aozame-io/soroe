/** The inputs of the Controls panel, one at a time. */
import { describe, expect, test } from 'bun:test';

import { controlFor } from '../../../src/ui/controls/controlInputs';
import { setupDom } from '../../support/dom';

setupDom('');

const input = (el: HTMLElement): HTMLInputElement => {
  const found = el.querySelector('input');
  if (found === null) throw new Error('no input');
  return found;
};

describe('controls', () => {
  test('a range gets its value after min, max and step', () => {
    // A browser fits the value to the min, max and step the input has at that moment: 0.5 became 1
    // with the step still 1. happy-dom does not, so the order is looked at instead.
    const seen: (string | null)[][] = [];
    const proto = HTMLInputElement.prototype;
    const value = Object.getOwnPropertyDescriptor(proto, 'value');
    if (value === undefined) throw new Error('no value property');
    Object.defineProperty(proto, 'value', {
      ...value,
      set(this: HTMLInputElement, next: string) {
        seen.push(['type', 'min', 'max', 'step'].map((name) => this.getAttribute(name)));
        value.set?.call(this, next);
      },
    });
    try {
      const control = { type: 'range', min: 0, max: 1, step: 0.1 } as const;
      expect(input(controlFor('ratio', { control }, 0.5, () => undefined)).value).toBe('0.5');
    } finally {
      Object.defineProperty(proto, 'value', value);
    }
    expect(seen).toEqual([['range', '0', '1', '0.1']]);
  });
});
