/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { DragArea, DragHandle } from '@soroe/ui/preact';

import { Canvas } from './drag/canvas';
import { FolderTree, type Page } from './drag/folderTree';
import { NestedBoard } from './drag/nestedBoard';
import { Photos } from './drag/photos';
import { Playlist } from './drag/playlist';
import { Sheet } from './drag/sheet';
import { inEnglish } from './language';

/**
 * Drag and drop for your own elements. Mark the lists with `dragList`, the items with `dragItem` and
 * the places that take items with `dropPlace`. `onMove` and `onDrop` say what happened, and
 * `moveItems`, `moveBetween` and `moveInTree` make your new data of it.
 *
 * Every item can also be moved with a finger, with the arrow keys on its `DragHandle`, and with the
 * menu that a press on the handle opens. Screen readers hear where it went.
 */
const meta: Meta = {
  title: 'Components/DragArea',
  component: DragArea,
  subcomponents: { DragHandle },
};
export default meta;

const named = (...titles: string[]) => titles.map((title) => ({ id: title, title }));

const page = (title: string, ...children: Page[]): Page => ({ id: title, title, children });

/** A list in the order of the user. */
export const Default: StoryObj = {
  render: () => <Playlist songs={named('Morning', 'Rain', 'Harbor', 'Night train')} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const titles = () =>
      canvas
        .getAllByLabelText(/^Move /u, { selector: 'summary' })
        .map((el) => el.getAttribute('aria-label'));
    const handle = () => canvas.getByLabelText('Move Morning', { selector: 'summary' });
    handle().focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(titles().slice(0, 2)).toEqual(['Move Rain', 'Move Morning']));
    await expect(canvas.getByRole('status')).toHaveTextContent('Morning, 2 of 4');
    await expect(handle()).toHaveFocus();
  }),
};

/** Cards go between columns, and the columns are put in order too. `group` keeps the two apart. */
export const BoardOfColumns: StoryObj = {
  render: () => (
    <NestedBoard
      columns={[
        { id: 'todo', title: 'To do' },
        { id: 'doing', title: 'Doing' },
        { id: 'done', title: 'Done' },
      ]}
      cards={{
        todo: named('Buy milk', 'Water the plants', 'Call Ada'),
        doing: named('Send the invoice'),
        done: [],
      }}
    />
  ),
};

/** The lists are inside of the items: a page goes between others, or onto one. */
export const TreeOfPages: StoryObj = {
  render: () => (
    <FolderTree
      pages={[
        page('Travel', page('Kyoto', page('Hotels')), page('Lisbon')),
        page('Recipes'),
        page('Work'),
      ]}
    />
  ),
};

/** Select some with a press, and drag one of them: all go along. The bin does not take a starred one. */
export const SelectedTogether: StoryObj = {
  render: () => (
    <Photos
      photos={['Sea', 'Hill', 'Dune', 'Lake', 'Wood', 'Snow', 'City', 'Rose'].map((title, i) => ({
        id: title,
        title,
        hue: i * 45,
        locked: title === 'Hill',
      }))}
    />
  ),
};

/** In a table, a line shows where a row or a column goes. */
export const RowsAndColumns: StoryObj = {
  render: () => (
    <Sheet
      columns={named('City', 'Country', 'People')}
      rows={[
        ['Osaka', 'Japan', '2.7 M'],
        ['Lisbon', 'Portugal', '0.5 M'],
        ['Lima', 'Peru', '10 M'],
      ].map(([City = '', Country = '', People = '']) => ({
        id: City,
        cells: { City, Country, People },
      }))}
    />
  ),
};

/** `onDrop` says where in the place it was let go. The arrow keys push a shape. */
export const PlacedFreely: StoryObj = {
  render: () => (
    <Canvas
      kinds={['Note', 'Box']}
      shapes={[
        { id: 'Start', title: 'Start', x: 40, y: 40 },
        { id: 'End', title: 'End', x: 240, y: 160 },
      ]}
    />
  ),
};
