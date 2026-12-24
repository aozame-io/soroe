/** @jsxImportSource #jsx */
import { mathjax } from '@soroe/diagram/math';
import { DiagramEditor, writeDrawio, type DiagramEditorProps } from '@soroe/diagram/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { openFormat } from './diagramPanels';
import { inEnglish } from './language';
import { process } from './sampleBpmn';
import {
  around,
  drawn,
  empty,
  fromText,
  order,
  prices,
  services,
  signIn,
  sequence,
} from './sampleDiagram';
import { circle } from './sampleMath';
import { office } from './sampleNetwork';

/**
 * Draws diagrams: shapes that are joined by lines, on one page or several, opened and saved as `.drawio` files.
 *
 * - It comes from `@soroe/diagram`, a package of its own beside `@soroe/ui`
 * - Drag from the arrow beside a chosen shape to another one to join them, or press the arrow to add a joined shape
 * - Double-click a shape to write on it. The keyboard reaches everything too: Enter chooses the first shape, Tab the
 *   next, and the arrow keys move it
 * - What a file holds that the editor does not know stays in it when it is saved
 * - Say in `label` what the drawing is, and give it a height with `className`
 */
const meta: Meta<DiagramEditorProps> = {
  title: 'Diagrams/DiagramEditor',
  component: DiagramEditor,
  args: { label: 'Sign-in flow', defaultDiagram: signIn },
  argTypes: {
    diagram: { control: false },
    defaultDiagram: { control: false },
    words: { control: false },
  },
};
export default meta;

type Story = StoryObj<DiagramEditorProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(12));
    drawing.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(canvas.getByText('Ellipse “Open the app”, 1 of 12')).toBeInTheDocument(),
    );
  }),
};

/** A new drawing. A press on a shape in the list puts it in the middle, a mouse can drag it to its place. */
export const Empty: Story = {
  args: { label: 'New diagram', defaultDiagram: empty },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await canvas.findByRole('navigation', { name: 'Pages' });
    // On a phone the list is closed at first
    if (canvas.queryByRole('button', { name: 'Rectangle' }) === null)
      await userEvent.click(canvas.getByRole('button', { name: 'Shapes' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Rectangle' }));
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(1));
    // The drawing is drawn at once, the bar around it when the framework comes to it
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Undo' })).toBeEnabled());
  }),
};

/** Ctrl+F finds a text on any page, and the overview in the corner shows which part of the page is in sight. */
export const Finding: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(12));
    await userEvent.click(canvas.getByRole('button', { name: 'Overview' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Find a text' }));
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Find a text' }), 'pass');
    await waitFor(() => expect(canvas.getByText('1 of 1')).toBeVisible());
  }),
};

/** Containers hold shapes: drag one in or out, move them together, and fold the container with the sign at its title. */
export const Containers: Story = {
  args: { label: 'An order', defaultDiagram: order },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(11));
    drawing.focus();
    await userEvent.keyboard('{Enter}');
    await openFormat(canvas, userEvent);
    await userEvent.click(await canvas.findByRole('button', { name: 'Fold' }));
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(7));
    await userEvent.click(await canvas.findByRole('button', { name: 'Unfold' }));
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(11));
  }),
};

/** “My shapes” keeps what is used often: choose something, press the plus sign, and put it on any page. */
export const OwnShapes: Story = {
  args: {
    label: 'An order',
    defaultDiagram: order,
    defaultOwnShapes: [{ name: 'Sign-in', drawing: writeDrawio(signIn) }],
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(11));
    if (canvas.queryByRole('region', { name: 'My shapes' }) === null)
      await userEvent.click(canvas.getByRole('button', { name: 'Shapes' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Sign-in' })).toBeEnabled());
    drawing.focus();
    await userEvent.keyboard('{Enter}');
    const keep = canvas.getByRole('button', { name: 'Keep what is chosen as a shape' });
    await waitFor(() => expect(keep).toBeEnabled());
    await userEvent.click(keep);
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Customer' })).toBeEnabled());
  }),
};

/** “Find a shape” looks through every kind of shape. Lifelines take messages at the height where they are let go. */
export const SequenceDiagram: Story = {
  args: { label: 'Sign-in', defaultDiagram: sequence },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(7));
    if (canvas.queryByRole('complementary', { name: 'Shapes' }) === null)
      await userEvent.click(canvas.getByRole('button', { name: 'Shapes' }));
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Find a shape' }), 'uml');
    await userEvent.clear(canvas.getByRole('searchbox', { name: 'Find a shape' }));
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Find a shape' }), 'sequence');
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Rectangle' })).toBeNull());
    await expect(canvas.getByRole('button', { name: 'Lifeline' })).toBeVisible();
  }),
};

/** New lines go around the shapes in between, and find another way when a shape is moved into theirs. */
export const AroundShapes: Story = {
  args: { label: 'Around shapes', defaultDiagram: around },
  play: inEnglish(async ({ canvas }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(9));
  }),
};

/** A text of Mermaid or SQL becomes shapes and lines that can be edited, with “Insert from text” in the File menu. */
export const FromText: Story = {
  args: { label: 'From a text', defaultDiagram: fromText },
  play: inEnglish(async ({ canvas }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(13));
  }),
};

/** The first press chooses a table, the next one a cell. Tab writes on in the next cell, and adds a row after the last. */
export const Tables: Story = {
  args: { label: 'Prices', defaultDiagram: prices },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(21));
    drawing.focus();
    await userEvent.keyboard('{Enter}');
    await openFormat(canvas, userEvent);
    await expect(await canvas.findByRole('spinbutton', { name: 'Rows' })).toHaveValue(4);
  }),
};

/** “Insert a template” in the File menu has drawings to begin with. Those of the app, in `templates`, come first. */
export const Templates: Story = {
  args: {
    label: 'New diagram',
    defaultDiagram: empty,
    templates: [{ name: 'Sign-in', drawing: writeDrawio(signIn) }],
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await canvas.findByRole('navigation', { name: 'Pages' });
    await userEvent.click(canvas.getByLabelText('File', { selector: 'summary' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Insert a template' }));
    const own = await canvas.findByRole('button', { name: 'Sign-in' });
    await waitFor(() => expect(own).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Mind map' }));
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(25));
  }),
};

/** The names in the text are filled in with data. With `readOnly`, a click opens the link of a shape. */
export const LinksAndData: Story = {
  args: { label: 'Services', defaultDiagram: services },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing.querySelectorAll('[data-thing]')).toHaveLength(3));
    drawing.focus();
    await userEvent.keyboard('{Enter}');
    await openFormat(canvas, userEvent);
    const owner = await canvas.findByRole('textbox', { name: 'owner' });
    await userEvent.clear(owner);
    await userEvent.type(owner, 'Aoi');
    await waitFor(() =>
      expect(drawing.querySelector('[data-thing="shop"]')).toHaveTextContent('Aoi'),
    );
  }),
};

/** Shapes as a hand draws them, and lines on which dashes, dots or rings show which way something goes. A button stops them. */
export const HandDrawnAndFlow: Story = {
  args: { label: 'From order to mail', defaultDiagram: drawn },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    // A ring is drawn as two
    await waitFor(() => expect(drawing.querySelectorAll('path[data-flow]')).toHaveLength(4));
    await userEvent.click(canvas.getByRole('button', { name: 'Stop the flow' }));
    await waitFor(() => expect(drawing).toHaveAttribute('data-flow', 'still'));
    await userEvent.click(await canvas.findByRole('button', { name: 'Let it flow' }));
    await waitFor(() => expect(drawing).toHaveAttribute('data-flow', 'on'));
  }),
};

/** A process in BPMN. The panel on the right changes the sign of the chosen event, task or gateway. */
export const BpmnProcess: Story = {
  args: { label: 'An order', defaultDiagram: process },
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    await canvas.findByRole('application', { name: 'Drawing' });
    const look = await waitFor(() => {
      const found = canvasElement.querySelector('[data-thing="look"]');
      if (found === null) throw new Error('nothing drawn yet');
      return found;
    });
    await userEvent.click(look);
    await openFormat(canvas, userEvent);
    const task = await canvas.findByRole('combobox', { name: 'Task' });
    await expect(task).toHaveValue('user');
    await userEvent.selectOptions(task, 'script');
    await waitFor(() => expect(task).toHaveValue('script'));
  }),
};

/** The devices of an office and the cables between them. The list has more of them under “Network”. */
export const OfficeNetwork: Story = {
  args: { label: 'The office', defaultDiagram: office },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await canvas.findByRole('application', { name: 'Drawing' });
    // On a phone the list is closed at first
    if (canvas.queryByRole('searchbox', { name: 'Find a shape' }) === null)
      await userEvent.click(canvas.getByRole('button', { name: 'Shapes' }));
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Find a shape' }), 'server');
    await expect(await canvas.findByRole('button', { name: 'Mail server' })).toBeVisible();
  }),
};

/** Formulas in the texts, drawn by MathJax, which is loaded with the first page that has some. They are written as in draw.io. */
export const Formulas: Story = {
  args: { label: 'The area of a circle', defaultDiagram: circle, formulas: mathjax },
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    await canvas.findByRole('application', { name: 'Drawing' });
    const formulasOn = () => canvasElement.querySelectorAll('[data-thing] [role="img"]').length;
    await waitFor(() => expect(formulasOn()).toBe(3));
    await openFormat(canvas, userEvent);
    const choice = await canvas.findByRole('checkbox', { name: 'Formulas' });
    await userEvent.click(choice);
    await waitFor(() => expect(formulasOn()).toBe(0));
    await userEvent.click(choice);
    await waitFor(() => expect(formulasOn()).toBe(3));
  }),
};

/** In the dark theme the paper is dark, and each color stands out from it as much as before. `paper="white"` keeps it white. */
export const DarkPaper: Story = {
  args: { label: 'Prices', defaultDiagram: prices },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const drawing = await canvas.findByRole('application', { name: 'Drawing' });
    await waitFor(() => expect(drawing).toHaveAttribute('data-paper', 'theme'));
    await openFormat(canvas, userEvent);
    const white = await canvas.findByRole('checkbox', { name: 'White paper in the dark theme' });
    await userEvent.click(white);
    await waitFor(() => expect(drawing).toHaveAttribute('data-paper', 'white'));
    await userEvent.click(white);
    await waitFor(() => expect(drawing).toHaveAttribute('data-paper', 'theme'));
  }),
};

/** With `readOnly` the drawing can be moved, zoomed and downloaded, and not changed. */
export const ReadOnly: Story = {
  args: { readOnly: true },
  play: inEnglish(async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Zoom in' });
    await expect(canvas.queryByRole('button', { name: 'Undo' })).toBeNull();
  }),
};
