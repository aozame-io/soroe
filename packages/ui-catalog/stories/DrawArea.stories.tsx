/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Button,
  Card,
  Heading,
  DrawArea,
  type DrawAreaProps,
  drawingSvg,
  type DrawShape,
  Image,
  Stack,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';
import { HILLS } from './pictures';

const RED = '#e5232e';
/** What someone wrote on the photo before. */
const NOTES: readonly DrawShape[] = [
  {
    kind: 'ellipse',
    points: [
      { x: 690, y: 60 },
      { x: 870, y: 240 },
    ],
    color: RED,
    width: 6,
  },
  {
    kind: 'arrow',
    points: [
      { x: 520, y: 330 },
      { x: 690, y: 210 },
    ],
    color: RED,
    width: 6,
  },
  {
    kind: 'text',
    text: 'Sun',
    points: [
      { x: 430, y: 320 },
      { x: 500, y: 360 },
    ],
    color: RED,
    width: 6,
  },
];

/** The shadow root of the drawing: what is drawn is not in the page around it. */
const drawn = (canvasElement: HTMLElement): ShadowRoot | null | undefined =>
  canvasElement.querySelector('[data-soroe-draw]')?.shadowRoot;
const shapes = (canvasElement: HTMLElement): number =>
  drawn(canvasElement)?.querySelectorAll('.board > *').length ?? 0;
/** The red text reads on the photo, not on the empty box before the photo is there: axe looks after this. */
const photoThere = async (canvasElement: HTMLElement): Promise<void> => {
  await waitFor(() =>
    expect(canvasElement.querySelector('img')?.naturalWidth ?? 0).toBeGreaterThan(0),
  );
};

/**
 * Draws and writes over what is in it: a photo, a page of a PDF, a plan. For photos of a place with
 * what has to be repaired, corrections to a draft, or an answer to `where does it hurt?`.
 *
 * - `onChange` gives the drawing as plain data to save, and `value` shows it again. It fits the
 *   element at any size
 * - Two fingers scroll the page while one draws, and with a pen the hand does not draw
 * - With the keys: the arrow keys move a cross, Enter puts the pen down and lifts it
 * - `drawingSvg` makes a picture of the drawing
 */
const meta: Meta<DrawAreaProps> = {
  title: 'Components/DrawArea',
  component: DrawArea,
  args: {
    label: 'Photo of the hills',
    // With its size the photo has its room from the start: the drawing over it is not drawn beside it
    children: <Image src={HILLS} alt="Hills under the sun" width={640} height={360} />,
  },
  argTypes: { children: { control: false } },
};
export default meta;

/** A photo to draw on. */
export const Default: StoryObj<DrawAreaProps> = {
  args: { defaultTool: 'pen' },
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    await waitFor(() => expect(drawn(canvasElement)?.querySelector('.glass')).toBeVisible());
    drawn(canvasElement)?.querySelector<HTMLElement>('.glass')?.focus();
    await userEvent.click(canvas.getByRole('button', { name: 'Line' }));
    drawn(canvasElement)?.querySelector<HTMLElement>('.glass')?.focus();
    await userEvent.keyboard('{Enter}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}');
    await waitFor(() => expect(shapes(canvasElement)).toBe(1));
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await expect(shapes(canvasElement)).toBe(0);
    await userEvent.click(canvas.getByRole('button', { name: 'Redo' }));
    await expect(shapes(canvasElement)).toBe(1);
  }),
};

/** A drawing that was saved, to look at. What is under it can be used. */
export const ReadOnly: StoryObj<DrawAreaProps> = {
  args: { value: NOTES, readOnly: true },
  play: async ({ canvasElement }) => {
    await photoThere(canvasElement);
    await waitFor(() => expect(shapes(canvasElement)).toBe(3));
  },
};

function Kept(props: DrawAreaProps) {
  const [notes, setNotes] = useState(NOTES);
  const save = (): void => {
    const picture = drawingSvg(notes, { width: 640, height: 360 });
    const link = document.createElement('a');
    link.href = `data:image/svg+xml,${encodeURIComponent(picture)}`;
    link.download = 'notes.svg';
    link.click();
  };
  return (
    <Stack>
      <DrawArea {...props} value={notes} onChange={setNotes} />
      <Button onClick={save}>Save the drawing</Button>
    </Stack>
  );
}

/** The app keeps the drawing, and gives it out as a picture. */
export const KeptByTheApp: StoryObj<DrawAreaProps> = {
  render: (args) => <Kept {...args} />,
  play: ({ canvasElement }) => photoThere(canvasElement),
};

/** Anything can be under it, and an app chooses the tools and the colors. */
export const OverAnything: StoryObj<DrawAreaProps> = {
  args: {
    label: 'Draft of the notice',
    tools: ['none', 'laser', 'pen', 'eraser'],
    colors: [
      { value: '#0f7b4d', title: 'Reads well' },
      { value: '#e5232e', title: 'To change' },
    ],
    children: (
      <Card>
        <Heading level={3}>The library is closed on Friday</Heading>
        <p>Books can be returned at the box beside the door. We open again on Saturday at ten.</p>
      </Card>
    ),
  },
};
