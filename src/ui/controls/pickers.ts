/** The date and file controls, and what every control input is given. */
import { fileField, textField, valueOf } from '#ui';

import type { ControlConfig } from '../../shared/types';

export type Set = (value: unknown) => void;
export type Input = {
  id: string;
  /** The name of the arg, which is in another cell. */
  name: string;
  value: unknown;
  config: ControlConfig;
  options: readonly unknown[];
  set: Set;
};

/** A value as the text of a field. */
export function text(value: unknown): string {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' ? value : JSON.stringify(value);
}

const two = (n: number): string => String(n).padStart(2, '0');

/** `2026-01-02T03:04` in the user's time zone, which is what a `datetime-local` input shows. */
function localDateTime(d: Date): string {
  return `${String(d.getFullYear()).padStart(4, '0')}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
}

/** The day and the time, as in Storybook: a date arg keeps its time when the day is changed. */
export function dateInput({ id, name, value, set }: Input): HTMLElement {
  const d =
    typeof value === 'number' || typeof value === 'string' || value instanceof Date
      ? new Date(value)
      : undefined;
  const v = d !== undefined && !Number.isNaN(d.getTime()) ? localDateTime(d) : '';
  return textField({
    type: 'datetime-local',
    id,
    'aria-label': name,
    value: v,
    onChange: (e) => {
      const time = new Date(valueOf(e)).getTime();
      set(Number.isNaN(time) ? undefined : time);
    },
  });
}

/** The picked files as object URLs (an array, also for one file), as Storybook's `file` control. */
export function fileInput({ id, name, config, set }: Input): HTMLElement {
  let urls: string[] = [];
  return fileField({
    id,
    'aria-label': name,
    multiple: true,
    accept: config.accept,
    onChange: (e) => {
      if (!(e.target instanceof HTMLInputElement)) return;
      urls.forEach((url) => {
        URL.revokeObjectURL(url);
      });
      urls = [...(e.target.files ?? [])].map((file) => URL.createObjectURL(file));
      set(urls.length === 0 ? undefined : urls);
    },
  });
}
