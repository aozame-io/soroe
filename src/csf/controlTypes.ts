/** The kinds of control an arg can get in the Controls panel (`argTypes.x.control`). */
export type ControlType =
  | 'text'
  | 'number'
  | 'range'
  | 'boolean'
  | 'color'
  | 'date'
  | 'select'
  | 'multi-select'
  | 'radio'
  | 'inline-radio'
  | 'check'
  | 'inline-check'
  | 'object'
  | 'function'
  | 'file';

export type ControlConfig = {
  type: ControlType;
  min?: number;
  max?: number;
  step?: number;
  presetColors?: (string | { color: string; title?: string })[];
  labels?: Record<string, string>;
  /** `file`: the kinds of file the picker offers (`.png`, `image/*`). */
  accept?: string;
};
