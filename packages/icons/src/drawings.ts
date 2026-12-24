/* oxlint-disable max-lines -- 1 行 1 アイコンの一覧。分けると、どこに何があるか探しにくくなる */
/**
 * What each icon draws, on a 16×16 grid with a line of 1.3: the `d` of one `<path>`, so that an app
 * needs no inner HTML. Drawn for Soroe; do not copy the icons of other products.
 *
 * A dot is a tiny square: the round line around it makes it a circle.
 */

// Arrows and directions
export const arrowUp = 'M8 13.5V2.5M3.5 7 8 2.5 12.5 7';
export const arrowDown = 'M8 2.5v11M3.5 9 8 13.5 12.5 9';
export const arrowLeft = 'M13.5 8h-11M7 3.5 2.5 8 7 12.5';
export const arrowRight = 'M2.5 8h11M9 3.5 13.5 8 9 12.5';
export const arrowUpRight = 'M4 12 12 4M5.5 4H12v6.5';
export const arrowUpDown = 'M5 13V3M2.5 5.5 5 3l2.5 2.5M11 3v10M8.5 10.5 11 13l2.5-2.5';
export const chevronUp = 'M4 10l4-4 4 4';
export const chevronDown = 'M4 6l4 4 4-4';
export const chevronLeft = 'M10 4l-4 4 4 4';
export const chevronRight = 'M6 4l4 4-4 4';
export const chevronsUpDown = 'M5 6l3-3 3 3M5 10l3 3 3-3';
export const chevronsLeft = 'M12.5 4l-4 4 4 4M7.5 4l-4 4 4 4';
export const chevronsRight = 'M3.5 4l4 4-4 4M8.5 4l4 4-4 4';
export const cornerDownLeft = 'M13.5 3v4.5a2 2 0 0 1-2 2h-9M6 6 2.5 9.5 6 13';
export const backspace =
  'M6 3.5h7a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6L2 8ZM8.25 6.25l3 3M11.25 6.25l-3 3';
export const undo = 'M5.5 3 2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H7';
export const redo = 'M10.5 3l3 3-3 3M13.5 6h-7a4 4 0 0 0 0 8H9';
export const reload = 'M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.5H11';
export const reset = 'M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.5H5';
export const sync =
  'M2.5 7.5a5.5 5.5 0 0 1 10-2.7M12.8 2v3H9.8M13.5 8.5a5.5 5.5 0 0 1-10 2.7M3.2 14v-3h3';
export const move = 'M8 1.5v13M1.5 8h13M6 3.5l2-2 2 2M6 12.5l2 2 2-2M3.5 6l-2 2 2 2M12.5 6l2 2-2 2';
export const expand = 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10';
export const shrink = 'M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5';

// Actions
export const search = 'M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM10.5 10.5l3 3';
export const zoomIn = 'M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM10.5 10.5l3 3M5 7h4M7 5v4';
export const zoomOut = 'M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM10.5 10.5l3 3M5 7h4';
export const plus = 'M8 3v10M3 8h10';
export const minus = 'M3 8h10';
export const close = 'M4 4l8 8M12 4l-8 8';
export const check = 'M3 8.5l3 3 7-7';
export const checkCheck = 'M1.5 8.5l3 3 7-7M8.2 11.5l6.3-7';
export const pencil = 'M10.5 2.5l3 3-8 8h-3v-3ZM9 4l3 3';
export const eraser = 'M8.5 3 13 7.5 7.5 13h-3l-2-2a1.4 1.4 0 0 1 0-2ZM5.5 6l4.5 4.5M7.5 13h6';
export const line = 'M3 13 13 3';
export const laserPointer =
  'M10.5 5.3h.4v.4h-.4ZM2.5 13.5 8 8M10.5 2v2M14 5.5h-2M13.2 2.8 11.8 4.2';
export const trash = 'M3 4h10M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5';
export const copy =
  'M6 5h6.5a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-6.5a1 1 0 0 1-1-1v-6.5a1 1 0 0 1 1-1ZM3 10.5V2.5h8';
export const clipboard =
  'M4 3h8a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-9.5a1 1 0 0 1 1-1ZM5.5 4.5v-3h5v3Z';
export const scissors =
  'M6 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM6 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5.6 5.2 13.5 11.5M5.6 10.8 13.5 4.5';
export const save = 'M2.5 2.5h8.5l2.5 2.5v8.5h-11ZM5 2.5v3.5h5v-3.5M4.5 13.5v-4.5h7v4.5';
export const download = 'M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 11v2.5h11V11';
export const upload = 'M8 10V2M4.5 5.5 8 2l3.5 3.5M2.5 11v2.5h11V11';
export const share =
  'M5.8 8a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM13.8 3.5a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM13.8 12.5a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM5.6 7.1l4.8-2.7M5.6 8.9l4.8 2.7';
export const external = 'M9 2.5h4.5V7M13.5 2.5 7 9M11.5 9.5v4h-9v-9h4';
export const link =
  'M6.5 9.5 9.5 6.5M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1';
export const unlink =
  'M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1M2.5 2.5l11 11';
export const filter = 'M2 3.5h12l-4.5 5.5v4.5l-3-1.5v-3Z';
export const sliders =
  'M12 4.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM8 11.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM2 4.5h6M12 4.5h2M2 11.5h2M8 11.5h6';
export const settings =
  'M6.7 3.3 6.9 1.3H9.1L9.3 3.3 11.5 4.5 13.2 3.8 14.3 5.6 12.7 6.7V9.3L14.3 10.4 13.2 12.2 11.5 11.5 9.3 12.7 9.1 14.7H6.9L6.7 12.7 4.5 11.5 2.8 12.2 1.7 10.4 3.3 9.3V6.7L1.7 5.6 2.8 3.8 4.5 4.5ZM10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z';
export const menu = 'M2.5 4h11M2.5 8h11M2.5 12h11';
export const ellipsis = 'M3.3 7.8h.4v.4h-.4ZM7.8 7.8h.4v.4h-.4ZM12.3 7.8h.4v.4h-.4Z';
export const ellipsisVertical = 'M7.8 3.3h.4v.4h-.4ZM7.8 7.8h.4v.4h-.4ZM7.8 12.3h.4v.4h-.4Z';
export const grip =
  'M5.8 3.8h.4v.4h-.4ZM9.8 3.8h.4v.4h-.4ZM5.8 7.8h.4v.4h-.4ZM9.8 7.8h.4v.4h-.4ZM5.8 11.8h.4v.4h-.4ZM9.8 11.8h.4v.4h-.4Z';
export const eye =
  'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8ZM10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z';
export const eyeOff =
  'M2 2l12 12M6.6 3.7A6 6 0 0 1 8 3.5C12 3.5 14.5 8 14.5 8a11 11 0 0 1-1.8 2.4M10.1 10.1A3 3 0 0 1 5.9 5.9M4.2 4.9C2.5 6.1 1.5 8 1.5 8S4 12.5 8 12.5c1 0 1.9-.2 2.7-.6';
export const lock =
  'M4 7h8a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1ZM5 7V5a3 3 0 0 1 6 0v2';
export const unlock =
  'M4 7h8a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1ZM5 7V5a3 3 0 0 1 5.8-1';
export const logIn = 'M9.5 2.5h4v11h-4M2.5 8h7M6.5 5l3 3-3 3';
export const logOut = 'M6.5 2.5h-4v11h4M6.5 8h7M10.5 5l3 3-3 3';
export const power = 'M8 1.5v6M4.8 3.7a5.5 5.5 0 1 0 6.4 0';
export const printer = 'M4.5 9.5h7V14h-7ZM4.5 6V2h7v4M4.5 11.5h-2.5V6h12v5.5h-2.5';
export const pin = 'M5.5 1.5h5M6.5 1.5v5L4 9.5h8L9.5 6.5v-5M8 9.5v5';

// Status
export const circleCheck = 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM5.5 8.2l1.8 1.8 3.2-3.5';
export const circleX = 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM6 6l4 4M10 6l-4 4';
export const circlePlus = 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM8 5.5v5M5.5 8h5';
export const circleMinus = 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM5.5 8h5';
export const circleAlert = 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM8 5v3.5M8 10.8v.1';
export const info = 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM8 7.3v3.4M8 5.1v.1';
export const help =
  'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM6.3 6.3a1.75 1.75 0 1 1 2.6 1.6c-.6.4-.9.6-.9 1.2M8 11.1v.1';
export const warning = 'M8 2.2 14.2 13H1.8ZM8 6.5v3M8 11.3v.1';
export const ban = 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM3.8 3.8l8.4 8.4';
export const circle = 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z';
export const dot =
  'M9.8 8a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM8.6 8a.6.6 0 1 1-1.2 0 .6.6 0 0 1 1.2 0Z';
/** Smaller than a circle, larger than a dot. */
export const ring = 'M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z';
export const square =
  'M4 2.5h8a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5v-8a1.5 1.5 0 0 1 1.5-1.5Z';
export const squareDashed =
  'M5.5 5.5h5v5h-5ZM2 4.5V3a1 1 0 0 1 1-1h1.5M7 2h2M11.5 2H13a1 1 0 0 1 1 1v1.5M14 7v2M14 11.5V13a1 1 0 0 1-1 1h-1.5M9 14H7M4.5 14H3a1 1 0 0 1-1-1v-1.5M2 9V7';
export const squareCheck =
  'M4 2.5h8a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5v-8a1.5 1.5 0 0 1 1.5-1.5ZM5.3 8.2l2 2 3.5-4';
export const loader =
  'M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.4 3.4l2.1 2.1M10.5 10.5l2.1 2.1M3.4 12.6l2.1-2.1M10.5 5.5l2.1-2.1';
export const shield = 'M8 1.5 13.5 3.5v4c0 3.5-2.3 5.8-5.5 7-3.2-1.2-5.5-3.5-5.5-7v-4Z';
export const shieldCheck =
  'M8 1.5 13.5 3.5v4c0 3.5-2.3 5.8-5.5 7-3.2-1.2-5.5-3.5-5.5-7v-4ZM5.6 7.9l1.7 1.7 3.1-3.4';
export const bell = 'M4 11V6.5a4 4 0 0 1 8 0V11l1.5 1.5h-11ZM6.5 14.5h3';
export const bellOff = 'M12 8.5v-2A4 4 0 0 0 5.7 3.3M4 6.2V11l-1.5 1.5H12M6.5 14.5h3M2 2l12 12';

// People and messages
export const user = 'M11 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM2.5 14a5.5 5.5 0 0 1 11 0';
export const users =
  'M8.7 5a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 0 1 5.4 0ZM1.5 13.5a4.5 4.5 0 0 1 9 0M10.5 2.5a2.7 2.7 0 0 1 0 5M12 9.6a4.5 4.5 0 0 1 2.5 3.9';
export const userPlus =
  'M8.7 5a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 0 1 5.4 0ZM1.5 13.5a4.5 4.5 0 0 1 9 0M12.5 5v4M10.5 7h4';
export const mail =
  'M2.5 3h11a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1ZM2 4l6 5 6-5';
export const message = 'M2.5 2.5h11v8.5H8L4.8 13.8V11H2.5Z';
export const messages = 'M1.5 2h8.5v6H5.8L3.7 9.8V8H1.5ZM12.5 5.5h2v6h-2v2L10.3 11.5H6.5';
export const send = 'M14.5 1.5 9.5 14.5 7 9 1.5 6.5ZM14.5 1.5 7 9';
export const inbox = 'M4 3h8l2.5 6v4h-13V9ZM1.5 9h3.8l1 2h3.4l1-2h3.8';
export const phone =
  'M5.5 2h-3a.5.5 0 0 0-.5.5C2 8.9 7.1 14 13.5 14a.5.5 0 0 0 .5-.5v-3l-3-1.2-1.4 1.4a9 9 0 0 1-4.3-4.3L6.7 5Z';
export const heart = 'M8 13.5 2.6 8.1a3.3 3.3 0 0 1 4.7-4.7L8 4.1l.7-.7a3.3 3.3 0 0 1 4.7 4.7Z';
export const star = 'M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.2L8 11.5l-3.8 2 .7-4.2-3.1-3 4.3-.6Z';
export const bookmark = 'M4 2h8v12l-4-3-4 3Z';
export const thumbsUp =
  'M2 7h2.5v6.5H2ZM4.5 7 7 1.8c1.2 0 1.8.8 1.6 1.9L8.2 6H12a1.4 1.4 0 0 1 1.4 1.7l-1 4.7a1.4 1.4 0 0 1-1.4 1.1H4.5';
export const thumbsDown =
  'M2 9h2.5V2.5H2ZM4.5 9 7 14.2c1.2 0 1.8-.8 1.6-1.9L8.2 10H12a1.4 1.4 0 0 0 1.4-1.7l-1-4.7A1.4 1.4 0 0 0 11 2.5H4.5';
export const smile =
  'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM5.5 9.5a3 3 0 0 0 5 0M6 6.2v.1M10 6.2v.1';
export const atSign =
  'M9.8 8a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM8.6 8a.6.6 0 1 1-1.2 0 .6.6 0 0 1 1.2 0ZM10.5 5.5V9a1.8 1.8 0 0 0 3.5-.6V8a6 6 0 1 0-2.4 4.8';

// Files and content
export const file = 'M3.5 2h6l3 3v9h-9ZM9.5 2v3h3';
export const fileText = 'M3.5 2h6l3 3v9h-9ZM9.5 2v3h3M5.8 7.5h4.4M5.8 9.5h4.4M5.8 11.5h2.4';
export const filePlus = 'M3.5 2h6l3 3v9h-9ZM9.5 2v3h3M8 7.5v4M6 9.5h4';
export const folder = 'M2 4.5V12.5h12V5.5H8L6.5 4H2Z';
export const folderOpen = 'M2 12.5 4 7h11l-2.2 5.5ZM2 12.5V3.5h4.5L8 5h4.5v2';
export const folderPlus = 'M2 4.5V12.5h12V5.5H8L6.5 4H2ZM8 7.2v3.6M6.2 9h3.6';
export const archive = 'M1.5 2.5h13v3.5h-13ZM2.5 6v7.5h11V6M6.5 8.5h3';
export const paperclip =
  'M13 7.5 7.8 12.7a3.2 3.2 0 0 1-4.5-4.5L8.6 2.9a2.1 2.1 0 0 1 3 3L6.5 11a1 1 0 0 1-1.5-1.5L9.7 4.8';
export const image =
  'M3 2.5h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM6.7 6a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0ZM2.3 12.5 6 9l2 2 2.8-3L14 11.2';
export const camera =
  'M1.5 4.5h3L6 2.5h4l1.5 2h3v9h-13ZM10.5 8.7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z';
export const video =
  'M2.5 4h7a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1ZM10.5 7l4-2.2v6.4l-4-2.2';
export const book =
  'M3 12.5v-9A1.5 1.5 0 0 1 4.5 2H13v9.5H4a1 1 0 0 0-1 1A1.5 1.5 0 0 0 4.5 14H13v-2.5';
export const bookOpen =
  'M8 4C6.5 2.8 4.5 2.5 1.5 2.5v9.5c3 0 5 .3 6.5 1.5 1.5-1.2 3.5-1.5 6.5-1.5V2.5C11.5 2.5 9.5 2.8 8 4ZM8 4v9.5';
export const tag = 'M2 2h5.5l6.5 6.5L8.5 14 2 7.5ZM5.7 5a.7 .7 0 1 1-1.4 0 .7 .7 0 0 1 1.4 0Z';
export const hash = 'M6.5 2 5 14M11 2 9.5 14M2.5 5.5h11M2.5 10.5h11';
export const list =
  'M2.8 3.8h.4v.4h-.4ZM2.8 7.8h.4v.4h-.4ZM2.8 11.8h.4v.4h-.4ZM6 4h7.5M6 8h7.5M6 12h7.5';
export const listChecks = 'M8 4.5h5.5M8 11.5h5.5M2 4.5 3.5 6 6 3M2 11.5 3.5 13 6 10';
export const alignLeft = 'M2.5 3.5h11M2.5 6.5h7M2.5 9.5h11M2.5 12.5h7';
export const alignCenter = 'M2.5 3.5h11M4.5 6.5h7M2.5 9.5h11M4.5 12.5h7';
export const alignRight = 'M2.5 3.5h11M6.5 6.5h7M2.5 9.5h11M6.5 12.5h7';
export const textLtr = 'M2 5.5h12M10.5 2 14 5.5 10.5 9M10 12.5H5M6.5 11 5 12.5 6.5 14';
export const textRtl = 'M14 5.5H2M5.5 2 2 5.5 5.5 9M6 12.5h5M9.5 11l1.5 1.5L9.5 14';
export const bold = 'M4.5 2.5H8a2.6 2.6 0 0 1 0 5.2H4.5ZM4.5 7.7h4.3a2.9 2.9 0 0 1 0 5.8H4.5Z';
export const italic = 'M6.5 2.5H12M4 13.5h5.5M9.5 2.5l-3 11';
export const underline = 'M4.5 2v5a3.5 3.5 0 0 0 7 0V2M3.5 13.5h9';
export const type = 'M2.5 4.5v-2h11v2M8 2.5v11M6 13.5h4';
export const quote = 'M6.5 7.5h-4V4h4v4.5A3 3 0 0 1 4 11.5M13.5 7.5h-4V4h4v4.5a3 3 0 0 1-2.5 3';
export const palette =
  'M8 2a6 6 0 1 0 0 12c1 0 1.4-.7 1-1.5-.5-1 .1-2 1.2-2H12a2 2 0 0 0 2-2A6 6 0 0 0 8 2ZM5.8 7a.8 .8 0 1 1-1.6 0 .8 .8 0 0 1 1.6 0ZM8.3 4.8a.8 .8 0 1 1-1.6 0 .8 .8 0 0 1 1.6 0ZM11.3 5.5a.8 .8 0 1 1-1.6 0 .8 .8 0 0 1 1.6 0Z';
export const eyedropper =
  'M9 4.5l2.5 2.5L6 12.5l-3 1 1-3ZM8 3.5l4.5 4.5M10.2 5.8l2-2a1.2 1.2 0 0 0-1.7-1.7L8.5 4';
export const ruler = 'M2 11l9-9 3 3-9 9ZM5 8l1.5 1.5M7 6l1 1M9 4l1.5 1.5M4 10l.8.8';
export const angle = 'M3 2.5v11h11M3 8a5.5 5.5 0 0 1 5.5 5.5M3 13.5l8-8';
export const rotateLeft = 'M6 7h8v7H6ZM11 2.5H6A3.5 3.5 0 0 0 2.5 6v3M1 7.5 2.5 9 4 7.5';
export const rotateRight = 'M2 7h8v7H2ZM5 2.5h5A3.5 3.5 0 0 1 13.5 6v3M15 7.5 13.5 9 12 7.5';
export const flipHorizontal = 'M6 3.5v9H1.5ZM10 3.5v9h4.5ZM8 1.5v2M8 7v2M8 12.5v2';
export const rotate3d =
  'M14.5 8c0 1.5-2.9 2.8-6.5 2.8S1.5 9.5 1.5 8 4.4 5.2 8 5.2 14.5 6.5 14.5 8ZM8 1.5c1.6 0 2.8 2.9 2.8 6.5S9.6 14.5 8 14.5 5.2 11.6 5.2 8 6.4 1.5 8 1.5Z';

// Layout
export const home = 'M2 7.5 8 2l6 5.5M3.5 6.2V13.5h9V6.2M6.5 13.5V9.5h3v4';
export const grid = 'M2 2h12v12H2ZM6 2v12M10 2v12M2 6h12M2 10h12';
export const apps =
  'M3 2.5h3.5a.5 .5 0 0 1 .5 .5v3.5a.5 .5 0 0 1-.5 .5h-3.5a.5 .5 0 0 1-.5-.5v-3.5a.5 .5 0 0 1 .5-.5ZM9.5 2.5h3.5a.5 .5 0 0 1 .5 .5v3.5a.5 .5 0 0 1-.5 .5h-3.5a.5 .5 0 0 1-.5-.5v-3.5a.5 .5 0 0 1 .5-.5ZM3 9h3.5a.5 .5 0 0 1 .5 .5v3.5a.5 .5 0 0 1-.5 .5h-3.5a.5 .5 0 0 1-.5-.5v-3.5a.5 .5 0 0 1 .5-.5ZM9.5 9h3.5a.5 .5 0 0 1 .5 .5v3.5a.5 .5 0 0 1-.5 .5h-3.5a.5 .5 0 0 1-.5-.5v-3.5a.5 .5 0 0 1 .5-.5Z';
export const table =
  'M3 2.5h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM2 6h12M2 9.7h12M7 6v7.5';
export const columns =
  'M3 2.5h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM8 2.5v11';
export const layout =
  'M4 2.5h8a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5v-8a1.5 1.5 0 0 1 1.5-1.5ZM2.5 6h11M6 6v7.5';
export const aspectRatio =
  'M2.5 3.5h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1ZM4 8V6h2M12 8v2h-2';
export const panelLeft =
  'M3 2h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1ZM6 2v12';
export const panelRight =
  'M3 2h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1ZM10 2v12';
export const panelBottom =
  'M3 2h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1ZM2 10h12';
export const layers = 'M8 2 14.5 5.5 8 9 1.5 5.5ZM1.5 8.5 8 12l6.5-3.5';
export const compare = 'M8 1.5v13M6 3H2.5v10H6M10 3h3.5v10H10M4 8h1M11 8h1';
export const component = 'M8 1.5 14 5v6l-6 3.5L2 11V5ZM2 5l6 3.5L14 5M8 8.5v6';

// Devices and code
export const monitor =
  'M2.5 2.5h11a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-6.5a1 1 0 0 1 1-1ZM8 11v2.5M5 13.5h6';
export const laptop =
  'M4 3h8a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1ZM1.5 12.5h13';
export const smartphone =
  'M5.5 1.5h5a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-5a1.5 1.5 0 0 1-1.5-1.5v-10a1.5 1.5 0 0 1 1.5-1.5ZM7 12.5h2';
export const devices =
  'M1.5 10.5h7v2h-6ZM11.5 7.5h2a1 1 0 0 1 1 1v4.5a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-4.5a1 1 0 0 1 1-1ZM3 10.5v-7h10V6';
export const rotateDevice =
  'M5 2h6a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM1.5 8a6.5 6.5 0 0 0 1 3.5M14.5 8a6.5 6.5 0 0 0-1-3.5';
export const pointer = 'M4 2.5v10l2.6-2.4 1.9 4 1.7-.8-1.9-3.9h3.5Z';
export const inspect =
  'M7.5 7.5 9.8 14 11.2 11.2 14 9.8ZM6 13.5H3.5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1V6';
export const keyboard =
  'M2.5 3.5h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1ZM4.1 6.3h.4v.4h-.4ZM6.6 6.3h.4v.4h-.4ZM9.1 6.3h.4v.4h-.4ZM11.6 6.3h.4v.4h-.4ZM4.5 10h7';
export const terminal =
  'M2.5 2.5h11a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM4.5 6l2 2-2 2M8.5 10.2h3';
export const code = 'M5 4 1.5 8 5 12M11 4l3.5 4L11 12M9.2 2.8 6.8 13.2';
export const gitBranch =
  'M5.7 3.5a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM5.7 12.5a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM13.7 5a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM4 5.2v5.6M12 6.7c0 2.3-3 2.3-5 2.3-1.7 0-3 .5-3 1.8';
export const gitCommit = 'M10.8 8a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0ZM1.5 8h3.7M10.8 8h3.7';
export const gitMerge =
  'M5.7 3.5a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM5.7 12.5a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM13.7 10a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM4 5.2v5.6M4 5.2C4 8.3 6.5 10 10.3 10';
export const gitPullRequest =
  'M5 3.5a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM5 12.5a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM14.4 12.5a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM3.3 5.2v5.6M12.7 10.8V5.5a2 2 0 0 0-2-2H8.4M10.6 1.3 8.4 3.5l2.2 2.2';
export const bug =
  'M5 6.5a3 3 0 0 1 6 0V10a3 3 0 0 1-6 0ZM8 8v5M6 4 4.5 2M10 4l1.5-2M5 7.5 2 6M11 7.5l3-1.5M5 9.5H1.5M11 9.5h3.5M5.6 11.7 3 13.5M10.4 11.7l2.6 1.8';
export const database =
  'M13.5 4a5.5 2 0 1 1-11 0 5.5 2 0 0 1 11 0ZM2.5 4v8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2V4M2.5 8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2';
export const server =
  'M3 2.5h10a1 1 0 0 1 1 1v2.7a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-2.7a1 1 0 0 1 1-1ZM3 8.8h10a1 1 0 0 1 1 1v2.7a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-2.7a1 1 0 0 1 1-1ZM4.7 4.85v.1M4.7 11.15v.1M8 4.85h3.5M8 11.15h3.5';
export const cloud = 'M4.5 12.5a3 3 0 0 1-.4-6A4.2 4.2 0 0 1 12.2 7a2.8 2.8 0 0 1-.7 5.5Z';
export const wifi =
  'M1.5 6.3a9.5 9.5 0 0 1 13 0M4 9a6 6 0 0 1 8 0M6.2 11.4a2.7 2.7 0 0 1 3.6 0M8 13.4v.1';
export const plug = 'M3.5 5h9v2.5a4.5 4.5 0 0 1-9 0ZM5.5 1.5V5M10.5 1.5V5M8 12v2.5';
export const key =
  'M8 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM7.1 8.9 13.5 2.5M10.5 5.5l2 2M12.3 3.7l1.5 1.5';
export const flask =
  'M6 2h4M6.5 2v4.5L3 13a1 1 0 0 0 .9 1.5h8.2A1 1 0 0 0 13 13L9.5 6.5V2M4.5 10.5h7';
export const sparkles =
  'M6.5 3.5 7.8 7.2 11.5 8.5 7.8 9.8 6.5 13.5 5.2 9.8 1.5 8.5 5.2 7.2ZM12.5 1.5v4M10.5 3.5h4M12.8 11.7v2.6M11.5 13h2.6';
export const robot =
  'M5 5h6a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 5 5ZM5.8 7.8h.4v.4h-.4ZM9.8 7.8h.4v.4h-.4ZM8 5V2M1.3 8v2.5M14.7 8v2.5M6.5 10.8h3';
export const gauge = 'M3.2 12.8a6 6 0 1 1 9.6 0ZM8 9.8 10.6 6.8';
export const rocket =
  'M8 1.5c2.2 1.7 3.2 4 3.2 6.3V11H4.8V7.8C4.8 5.5 5.8 3.2 8 1.5ZM9.2 6.5a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0ZM4.8 7.8 2.3 10.3v2.9L4.8 11ZM11.2 7.8l2.5 2.5v2.9L11.2 11ZM8 13v1.5';

// Media
export const play = 'M4.5 2.8v10.4L13 8Z';
export const pause = 'M5.5 3v10M10.5 3v10';
export const stop =
  'M5.2 4h5.6A1.2 1.2 0 0 1 12 5.2v5.6a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 10.8V5.2A1.2 1.2 0 0 1 5.2 4Z';
export const skipBack = 'M12.5 3v10L5 8ZM3.5 3v10';
export const skipForward = 'M3.5 3v10L11 8ZM12.5 3v10';
export const shuffle =
  'M2 4.5h2c3.2 0 4.3 7 7.5 7H14M12 9.5l2 2-2 2M2 11.5h2c1.1 0 2-.8 2.7-1.9M9 6.4c.7-1.1 1.6-1.9 2.5-1.9H14M12 2.5l2 2-2 2';
export const repeat =
  'M3 7.5V6a2 2 0 0 1 2-2h8M11 2l2 2-2 2M13 8.5V10a2 2 0 0 1-2 2H3M5 14l-2-2 2-2';
export const repeatOne =
  'M3 7.5V6a2 2 0 0 1 2-2h8M11 2l2 2-2 2M13 8.5V10a2 2 0 0 1-2 2H3M5 14l-2-2 2-2M7.2 7.2l1.1-.8v3.4';
export const queue = 'M11 9.5v4l3.2-2ZM2 4h11M2 8h6.5M2 12h5';
export const volume = 'M2 6h2.5L8 3v10l-3.5-3H2ZM10.5 5.8a3 3 0 0 1 0 4.4M12.3 3.8a6 6 0 0 1 0 8.4';
export const volumeOff = 'M2 6h2.5L8 3v10l-3.5-3H2ZM10.8 6.2l3.6 3.6M14.4 6.2l-3.6 3.6';
export const captions =
  'M3.5 3.5h9a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1M5 7.2h2.5M9.5 7.2H11M5 9.6h1.5M8.5 9.6H11';
export const pictureInPicture =
  'M8.5 9h5v3.5h-5ZM13.5 6.5v-2a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1H6';
export const theater = 'M1.5 4.5h13v7h-13Z';
export const rewind = 'M8 3.5v9L2.5 8ZM13.5 3.5v9L8 8Z';
export const fastForward = 'M8 3.5v9L13.5 8ZM2.5 3.5v9L8 8Z';
export const mic =
  'M8 1.5h0a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-0a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5M5.5 14.5h5';
export const micOff =
  'M8 1.5h0a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-0a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5M5.5 14.5h5M2.5 2l11 11.5';
export const music =
  'M6.5 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM13.5 10.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM6.5 12V3.5l7-1.5v8.5';

// Time and places
export const calendar =
  'M3 3h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM2 6.5h12M5 1.5V4M11 1.5V4';
export const clock = 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM8 4.5V8l2.5 1.5';
export const history = 'M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.5H5M8 5v3l2 1.5';
export const hourglass = 'M4.5 2h7v2.5L9 8l2.5 3.5V14h-7v-2.5L7 8 4.5 4.5ZM3 2h10M3 14h10';
export const globe =
  'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM2 8h12M8 2c-2 2.2-2 9.8 0 12M8 2c2 2.2 2 9.8 0 12';
export const language =
  'M4.8 1v2M1 3h7.6M7 3C6.3 5.6 4.3 7.8 1.2 9M2.7 3C3.5 5.2 5 7 7.2 8.2M8 14.8l3.4-8 3.4 8M9.2 12.2h4.4';
export const mapPin =
  'M8 14.5S3 10 3 6.5a5 5 0 0 1 10 0C13 10 8 14.5 8 14.5ZM9.5 6.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z';
export const map = 'M1.5 4 6 2l4 2 4.5-2v10L10 14l-4-2-4.5 2ZM6 2v10M10 4v10';
export const navigation = 'M14 2 9 14 7.2 8.8 2 7Z';
export const flag = 'M3.5 14.5v-13M3.5 2.5h9.5L10.8 6 13 9.5H3.5';
export const sun =
  'M11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1';
export const moon = 'M13.5 9.5A5.5 5.5 0 1 1 6.5 2.5a4.5 4.5 0 0 0 7 7Z';

// Business
export const cart =
  'M7 13a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM12.5 13a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM1.5 2h2l1.7 8.5h7.3L14 4.5H4';
export const bag = 'M3 5h10l.7 9H2.3ZM5.5 7V4a2.5 2.5 0 0 1 5 0v3';
export const creditCard =
  'M2.5 3h11a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1ZM1.5 6.3h13M4 10.2h3';
export const receipt = 'M3.5 1.5h9v13l-2.2-1.5-2.3 1.5-2.3-1.5-2.2 1.5ZM6 5h4M6 8h4';
export const truck =
  'M1.5 3.5h8v8h-8ZM6 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM13 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM9.5 6.5h2.8l2.2 2.5v2.5h-5';
export const gift =
  'M2.5 7.5h11v6.5h-11ZM1.5 4.5h13v3h-13ZM8 4.5C5 4.5 4 3.5 4.3 2.4 4.8 1 7.5 1.2 8 4.5ZM8 4.5c3 0 4-1 3.7-2.1C11.2 1 8.5 1.2 8 4.5ZM8 4.5V14';
export const briefcase =
  'M2.5 4.5h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1ZM5.5 4.5v-2h5v2M1.5 8.5h13';
export const building = 'M3.5 14.5v-13h9v13ZM6.5 14.5v-3h3v3M6 4.5h1M9 4.5h1M6 8h1M9 8h1';
export const chartBar = 'M2.5 2v11.5h11.5M5.5 11V8M8.5 11V4.5M11.5 11V6.5';
export const chartLine = 'M2.5 2v11.5h11.5M5 10l2.7-3.5 2.3 2L13.5 4';
export const chartPie = 'M7 3a5.8 5.8 0 1 0 6 6H7ZM10 1.5V6h4.5A4.5 4.5 0 0 0 10 1.5Z';
export const trendingUp = 'M1.5 12 6 7.5l3 3L14.5 5M10.5 5h4v4';
export const trendingDown = 'M1.5 4 6 8.5l3-3L14.5 11M10.5 11h4V7';
export const target =
  'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM7.8 7.8h.4v.4h-.4Z';
export const activity = 'M1.5 8H4.5L6.5 2.5l3 11 2-5.5h3';
export const zap = 'M9 1.5 3 9h4.5L7 14.5 13 7H8.5Z';
export const lightbulb =
  'M6 11.5C6 10 3.8 9 3.8 6a4.2 4.2 0 0 1 8.4 0C12.2 9 10 10 10 11.5ZM6.3 14.2h3.4';
export const award = 'M12 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5.5 9.2 4.5 14.5 8 12.5l3.5 2-1-5.3';
