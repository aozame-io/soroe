/** The forms of the devices of a network. Each keeps the picture of its own size and is stretched to its box. */
import { COMPUTERS } from './computers';
import { CONNECTIONS } from './connections';
import type { Device } from './deviceTools';
import { box, type Form } from './form';
import { mapped, type Path } from './path';

export const DEVICES: Readonly<Record<string, Device>> = { ...COMPUTERS, ...CONNECTIONS };

function formFor({ size, body, on = [] }: Device): Form {
  const put = (path: Path, width: number, height: number): Path =>
    mapped(path, ({ x, y }) => ({ x: (x * width) / size.width, y: (y * height) / size.height }));
  return {
    outline: (width, height) => put(body, width, height),
    // A line ends beside the whole picture, not at the one part that is drawn first
    edge: box,
    on: (width, height) => on.map((part) => ({ ...part, path: put(part.path, width, height) })),
  };
}
export const NETWORK_FORMS: Readonly<Record<string, Form>> = Object.fromEntries(
  Object.entries(DEVICES).map(([name, device]) => [name, formFor(device)]),
);
