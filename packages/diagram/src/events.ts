/** What is used of the events of the frameworks, which each types in its own way. */
export type FieldEvent = { currentTarget: EventTarget | null };
export type KeyEvent = FieldEvent & { key: string; preventDefault: () => void };
export type PressEvent = {
  button: number;
  pointerType: string;
  clientX: number;
  clientY: number;
};

export const valueOf = ({ currentTarget }: FieldEvent): string =>
  currentTarget instanceof HTMLInputElement ||
  currentTarget instanceof HTMLTextAreaElement ||
  currentTarget instanceof HTMLSelectElement
    ? currentTarget.value
    : '';

/** The files that were chosen. The field is emptied, so that the same ones can be chosen again. */
export function filesOf({ currentTarget }: FieldEvent): File[] {
  if (!(currentTarget instanceof HTMLInputElement)) return [];
  const files = [...(currentTarget.files ?? [])];
  currentTarget.value = '';
  return files;
}
