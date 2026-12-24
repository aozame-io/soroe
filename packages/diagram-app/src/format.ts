/** The files the app opens and saves. Another format is added here, and as an extension in `manifest.ts`. */
import { readDrawio, writeDrawio, type Diagram } from '@soroe/diagram/preact';

/** The registered name of `.drawio` files. */
export const DRAWIO = 'application/vnd.jgraph.mxfile';

export const read = (text: string): Promise<Diagram> => readDrawio(text);
export const write = (diagram: Diagram): string => writeDrawio(diagram);

/** Whether the text of a drawing may go into a file of this name. A picture with a drawing in it would be damaged. */
export const takesDrawing = (name: string): boolean => /\.(?:drawio|xml)$/iu.test(name);

/** The name to save under: `plan.drawio.svg` becomes `plan.drawio`. */
export const savedName = (name: string): string =>
  takesDrawing(name) ? name : `${name.replace(/(?:\.drawio)?\.[a-z\d]+$/iu, '')}.drawio`;

export const OPENS = {
  [DRAWIO]: ['.drawio'],
  'application/xml': ['.xml'],
  'image/svg+xml': ['.svg'],
} as const;
export const SAVES = { [DRAWIO]: ['.drawio'] } as const;
