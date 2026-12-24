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
  currentTarget instanceof HTMLInputElement || currentTarget instanceof HTMLSelectElement
    ? currentTarget.value
    : '';
