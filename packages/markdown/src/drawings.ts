/**
 * The drawings of the buttons, on the 16×16 grid of `@soroe/icons` and with its line. Here and not
 * from there: that set has no numbered list and no struck-through letter, and an editor that needs
 * eleven drawings should not ask an app for a second package.
 */
export const DRAWINGS = {
  bold: 'M4.5 2.5H8a2.6 2.6 0 0 1 0 5.2H4.5ZM4.5 7.7h4.3a2.9 2.9 0 0 1 0 5.8H4.5Z',
  italic: 'M6.5 2.5H12M4 13.5h5.5M9.5 2.5l-3 11',
  strikethrough:
    'M11.3 4.6C10.9 3.3 9.6 2.5 8 2.5c-1.9 0-3.3 1-3.3 2.5 0 .9.5 1.6 1.4 2.1M2.5 8h11M10.2 9.6c.7.4 1.1 1 1.1 1.7 0 1.4-1.4 2.2-3.3 2.2-1.7 0-3-.8-3.4-2.1',
  heading: 'M3.5 2.5v11M12.5 2.5v11M3.5 8h9',
  quote: 'M6.5 7.5h-4V4h4v4.5A3 3 0 0 1 4 11.5M13.5 7.5h-4V4h4v4.5a3 3 0 0 1-2.5 3',
  code: 'M5 4 1.5 8 5 12M11 4l3.5 4L11 12M9.2 2.8 6.8 13.2',
  link: 'M6.5 9.5 9.5 6.5M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1',
  bulletedList:
    'M6 4h7.5M6 8h7.5M6 12h7.5M2.8 3.8h.4v.4h-.4ZM2.8 7.8h.4v.4h-.4ZM2.8 11.8h.4v.4h-.4Z',
  numberedList:
    'M7 4h6.5M7 12h6.5M2.3 3.2l1.2-.7v3.6M2.2 10.6c.1-.6.6-1 1.2-1 .7 0 1.2.4 1.2 1 0 .5-.3.8-.8 1.3l-1.6 1.6h2.6',
  taskList: 'M8 4.5h5.5M8 11.5h5.5M2 4.5 3.5 6 6 3M2 11.5 3.5 13 6 10',
  preview:
    'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8ZM10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
} as const;

export type DrawingName = keyof typeof DRAWINGS;
