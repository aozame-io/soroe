import type { LitElement } from 'lit';
import { property } from 'lit/decorators.js';
type Constructor<T> = new (...args: any[]) => T;
export const Sized = <T extends Constructor<LitElement>>(superClass: T) => {
  class SizedElement extends superClass {
    /** The size. */
    @property() size: 's' | 'm' = 'm';
  }
  return SizedElement as unknown as Constructor<{ size: 's' | 'm' }> & T;
};
