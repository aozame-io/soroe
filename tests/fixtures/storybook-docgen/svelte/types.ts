/** How it looks. */
export type Tone = 'info' | 'warning';
export interface Item { id: string; label: string }
export interface Base {
  /** Shared by every widget. */
  testId?: string;
}
