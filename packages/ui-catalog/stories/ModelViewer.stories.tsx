/** @jsxImportSource #jsx */
import {
  ModelViewer,
  type ModelEngine,
  type ModelPlace,
  type ModelViewerProps,
} from '@soroe/model/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import type { CommentThread } from '@soroe/ui/preact';

import { inEnglish } from './language';
import { avatar } from './sampleAvatar';
import { useKept } from './sampleComments';
import { bracket, cloud, windmill } from './sampleModel';

// Made once: the viewer opens a file again when it is given other bytes
const FILES = {
  windmill: windmill(),
  bracket: bracket(),
  cloud: cloud(),
  avatar: avatar(),
  // The start of a PNG, under the name of a model
  broken: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
};

/** An engine that never answers: the model stays on its way. */
const WAITING: ModelEngine = {
  open: () =>
    new Promise(() => {
      // Nothing ever calls back
    }),
};

/**
 * Shows a 3D model that the reader turns and looks at from near, in the look of the app: GLB and glTF,
 * VRM, STL, OBJ, PLY and 3MF.
 *
 * - It comes from `@soroe/model`, a package of its own beside `@soroe/ui`. three.js reads and draws the
 *   models: the app installs `three` with it, and it is loaded when the first model appears
 * - Say in `label` what the model shows. A screen reader cannot see the picture: it hears the label, and
 *   from where the model is seen after each turn
 * - Drag to turn, with Shift or the right button to move, and press twice on a place to look at it. The
 *   wheel scrolls the page until the model is pressed; from then on it zooms
 * - The arrow keys turn, with Shift they move, `+` and `-` zoom and Home goes back to the start
 * - An animation in the file starts with its button. Only the person in a VRM moves by itself, until the
 *   pause button is pressed, and stands still for those who asked for less motion
 */
const meta: Meta<ModelViewerProps> = {
  title: '3D/ModelViewer',
  component: ModelViewer,
  args: { src: FILES.windmill, label: 'A windmill' },
  argTypes: {
    src: { control: false },
    engine: { control: false },
    view: {
      control: 'select',
      options: ['corner', 'front', 'back', 'left', 'right', 'top', 'bottom'],
    },
  },
};
export default meta;

type Story = StoryObj<ModelViewerProps>;

/** three.js is fetched and started with the first model, on a machine that may have no graphics card. */
const OPENING = { timeout: 10_000 };

export const Default: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const model = canvas.getByRole('application', { name: 'A windmill' });
    await waitFor(
      () => expect(canvas.getByRole('button', { name: 'Turn left' })).toBeEnabled(),
      OPENING,
    );
    model.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent('Front right, from above'),
    );
    await userEvent.keyboard('{Home}');
    await waitFor(() =>
      expect(canvas.getByRole('combobox', { name: 'View' })).toHaveValue('corner'),
    );
  }),
};

/** `view` is a name, or a camera of your own: `{ turn, tilt, distance, target }`. */
export const Front: Story = { args: { view: 'front' } };

/** An STL has no color and no unit, and z is up in it. Turn it over with `up` when it lies on its side. */
export const ForPrinting: Story = { args: { src: FILES.bracket, label: 'A bracket' } };

/** A PLY without faces is a cloud of points, as a scanner makes it. */
export const PointCloud: Story = { args: { src: FILES.cloud, label: 'A wave' } };

/** The button at the end of the bar tells the format, the size and how much there is to draw. */
export const Details: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Details' });
    await waitFor(() => expect(button).toBeEnabled(), OPENING);
    await userEvent.click(button);
    await expect(canvas.getByRole('group', { name: 'Details' })).toHaveTextContent('GLB');
  }),
};

/**
 * A VRM is a person: with `vrm`, which hands over `@pixiv/three-vrm`, they breathe and blink, their hair
 * swings, and the list in the bar changes the face. The details say who made them, and what they may be used for.
 */
export const Avatar: Story = {
  args: {
    src: FILES.avatar,
    label: 'Mina, a girl with purple hair',
    vrm: () => import('@pixiv/three-vrm'),
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const faces = await canvas.findByRole('combobox', { name: 'Expression' }, OPENING);
    await userEvent.selectOptions(faces, 'Happy');
    await userEvent.click(canvas.getByRole('button', { name: 'Details' }));
    await expect(canvas.getByRole('group', { name: 'Details' })).toHaveTextContent('Made bySoroe');
  }),
};

const THREADS: CommentThread<ModelPlace>[] = [
  {
    id: 'plate',
    place: {
      point: [16, -8, 4],
      camera: { turn: 35, tilt: 30, distance: 0.7, target: [0.2, -0.3, 0.1] },
    },
    entries: [
      {
        id: 'plate-1',
        name: 'Ada Lovelace',
        date: '2026-12-22T10:00:00Z',
        text: '@Aoi Tanaka is 4 mm enough for the screws?',
      },
      {
        id: 'plate-2',
        name: 'Aoi Tanaka',
        mine: true,
        date: '2026-12-23T08:00:00Z',
        text: 'Yes, with M4.',
      },
    ],
  },
  {
    id: 'rib',
    place: { point: [-14, 2, 20] },
    entries: [
      {
        id: 'rib-1',
        name: 'Grace Hopper',
        date: '2026-12-23T09:30:00Z',
        text: 'Could the rib go up to the edge?',
      },
    ],
  },
  {
    id: 'gone',
    place: { point: [28, 0, 30], camera: { turn: 60, tilt: 20, distance: 1, target: [0, 0, 0] } },
    entries: [
      {
        id: 'gone-1',
        name: 'Grace Hopper',
        date: '2026-12-20T09:30:00Z',
        text: 'The second wall is in the way of the cable.',
      },
    ],
  },
];

function Commented(props: ModelViewerProps) {
  return <ModelViewer {...props} comments={useKept(THREADS)} />;
}

/**
 * With `comments`, places on the model can be commented on: press the plus in the list, then the place. The
 * marks go along as the model turns, and are fainter behind it. Choosing a comment goes back to where it was
 * written from. In a newer file, a comment with nothing of the model at its place stays in the list, which says so.
 */
export const WithComments: Story = {
  args: { src: FILES.bracket, label: 'A bracket' },
  render: (args) => <Commented {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const pin = await canvas.findByRole('button', { name: /^Comment by Ada Lovelace/u }, OPENING);
    await userEvent.click(pin);
    const list = canvas.getByRole('region', { name: 'Comments' });
    await waitFor(() => expect(list).toHaveTextContent('Yes, with M4.'));
    await waitFor(() =>
      expect(list).toHaveTextContent('What this was about is no longer in the file.'),
    );
  }),
};

/** While the model is on its way. */
export const Loading: Story = { args: { engine: WAITING } };

/** A file that is no model. */
export const Failure: Story = {
  args: { src: FILES.broken },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent('This file is not a 3D model'),
    );
  }),
};
