/**
 * Undo and redo of the diagram editor, over any edits: going back as often as there were steps gives the first
 * drawing again, and going forth as often the last one. What is seen on the way back is what was seen on the way there.
 *
 *   add, move, delete, undo, undo, undo → the drawing as it was opened; redo, redo, redo → as before the undos
 *
 * The expected drawings are those that the editor itself reported after each edit, written down as they came, not
 * worked out again.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record } from 'fast-check';

import { guessed } from '../../../packages/diagram/src/draw/text';
import { copyOf } from '../../../packages/diagram/src/editor/copies';
import { createEditor } from '../../../packages/diagram/src/editor/editor';
import { inserted, moved, ordered, removed } from '../../../packages/diagram/src/editor/edits';
import { grouped, ungrouped } from '../../../packages/diagram/src/editor/groups';
import { layerOf } from '../../../packages/diagram/src/editor/layers';
import { newShape } from '../../../packages/diagram/src/file/fresh';
import { newDiagram, type Page } from '../../../packages/diagram/src/model';
import { oracle } from '../oracle';

type Step = {
  does: 'add' | 'move' | 'copy' | 'delete' | 'front' | 'group' | 'apart' | 'page' | 'choose';
  at: number;
  by: number;
};

const inputs = array(
  record({
    does: constantFrom<Step['does']>(
      'add',
      'add',
      'move',
      'copy',
      'delete',
      'front',
      'group',
      'apart',
      'page',
      'choose',
    ),
    at: integer({ min: 0, max: 9 }),
    by: integer({ min: -30, max: 30 }),
  }),
  { maxLength: 30 },
);

const EDITS: Partial<Record<Step['does'], (page: Page, id: string, by: number) => Page>> = {
  add: (page, _, by) =>
    inserted(page, [newShape('ellipse', layerOf(page), { x: by, y: by, width: 40, height: 40 })]),
  move: (page, id, by) => moved(page, [id], { x: by, y: 0 }),
  copy: (page, id, by) => copyOf(page, [id], { x: by, y: by }, layerOf(page)).page,
  delete: (page, id) => removed(page, [id]),
  front: (page, id) => ordered(page, [id], 'front'),
  group: (page) =>
    grouped(
      page,
      page.things.map(({ id }) => id),
      layerOf(page),
    )?.page ?? page,
  apart: (page, id) => ungrouped(page, [id])?.page ?? page,
};

oracle<Step[]>({
  law: 'undo goes back through every edit to the drawing that was opened, and redo forth again',
  authority: 'docs/ui/diagram.md "The keyboard" (Ctrl+Z, Ctrl+Shift+Z)',
  inputs,
  edges: [
    [],
    [{ does: 'move', at: 0, by: 0 }],
    [
      { does: 'add', at: 0, by: 5 },
      { does: 'choose', at: 0, by: 0 },
      { does: 'page', at: 0, by: 0 },
      { does: 'add', at: 0, by: 5 },
    ],
  ],
  async check(steps) {
    const first = newDiagram('One');
    const seen = [first];
    const editor = createEditor(first, {
      measure: guessed,
      onDraw: () => undefined,
      onChange: (diagram) => {
        seen.push(diagram);
      },
    });
    steps.forEach(({ does, at, by }) => {
      const shapes = editor.page().things.filter((thing) => thing.kind === 'shape');
      const id = shapes[at % Math.max(1, shapes.length)]?.id ?? 'nobody';
      if (does === 'choose') editor.select([id]);
      else if (does === 'page') editor.addPage('Next');
      else editor.edit((page) => EDITS[does]?.(page, id, by) ?? page);
    });
    const wanted = [...seen];
    wanted.toReversed().forEach((diagram) => {
      expect(editor.diagram()).toBe(diagram);
      editor.undo();
    });
    expect(editor.canUndo()).toBe(false);
    wanted.forEach((diagram) => {
      expect(editor.diagram()).toBe(diagram);
      editor.redo();
    });
    expect(editor.canRedo()).toBe(false);
  },
});
