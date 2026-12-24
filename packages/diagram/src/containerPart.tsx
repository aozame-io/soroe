/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { Button, Choice } from '#soroe-ui';

import type { Commands } from './editor/commands';
import { patched, withLook } from './editor/edits';
import { ChooseRow, ColorRow, NumberRow } from './fields';
import type { SomeProps } from './formatParts';
import { plain, type Shape, type Thing } from './model';
import { hasSideTitle, isLane, paramsOf, titleOf } from './shapes/lanes';
import { isTable } from './shapes/tables';
import { swatchesOf } from './swatches';

import s from './panel.module.css';

/** Forms that are only what lies in them, or a text: nothing is put into those. */
const NEVER: ReadonlySet<string> = new Set(['group', 'text', 'line', 'image']);

/** The size that it was folded to is another one now. */
const withTitle = (one: Shape, change: Partial<Shape>): Shape =>
  isLane(one) ? { ...one, ...change, otherSize: one.collapsed ? one.otherSize : undefined } : one;

/** Which container the chosen shapes are in, and how the chosen containers are: what a drag does as well. */
export function ContainerPart({
  editor,
  commands,
  words,
  ids,
  shape,
}: SomeProps & { commands: Commands; shape: Shape }) {
  const { all, now } = commands.homes();
  const canHold = !NEVER.has(shape.shape) && shape.placed === undefined;
  if (all.length === 0 && !canHold) return null;
  const set = (change: (one: Shape) => Shape, group?: string): void => {
    const of = (thing: Thing): Thing => (thing.kind === 'shape' ? change(thing) : thing);
    editor.edit((page) => patched(page, ids, of), group === undefined ? {} : { group });
  };
  const nameOf = (one: Shape, at: number): string => {
    const name = plain(one.text).replaceAll('\n', ' ').trim();
    return name === '' ? words.containerName(at + 1) : name;
  };
  const side = hasSideTitle(shape) ? 'left' : 'top';
  return (
    <section className={s['part']} aria-label={words.container}>
      <h3 className={s['title']}>{words.container}</h3>
      {all.length === 0 ? null : (
        <ChooseRow
          label={words.isIn}
          value={now ?? ''}
          options={[
            ['', words.noContainer],
            ...all.map((one, i) => [one.id, nameOf(one, i)] as const),
          ]}
          onChange={(id) => commands.putInto(id === '' ? undefined : id)}
        />
      )}
      {canHold && !isLane(shape) ? (
        <Choice
          type="checkbox"
          checked={shape.container}
          onChange={(container: boolean) =>
            set((one) => (NEVER.has(one.shape) || isLane(one) ? one : { ...one, container }))
          }
        >
          {words.holds}
        </Choice>
      ) : null}
      {shape.container ? (
        <Button size="s" onClick={() => commands.fold(!shape.collapsed)}>
          {shape.collapsed ? words.unfold : words.fold}
        </Button>
      ) : null}
      {isLane(shape) ? (
        <>
          <ChooseRow
            label={words.titleAt}
            value={side}
            options={[
              ['top', words.titleSides.top],
              ['left', words.titleSides.left],
            ]}
            onChange={(to) =>
              set((one) =>
                withTitle(one, { textLook: { ...one.textLook, sideways: to === 'left' } }),
              )
            }
          />
          <NumberRow
            label={words.titleSize}
            value={titleOf(shape.box.width, shape.box.height, paramsOf(shape))}
            min={isTable(shape) ? 0 : 1}
            max={400}
            onChange={(startSize) =>
              set((one) => withTitle(one, { params: { ...one.params, startSize } }), 'title')
            }
          />
          <ColorRow
            label={words.body}
            value={shape.look.body}
            standard="#ffffff"
            swatches={swatchesOf(words.colorNames)}
            swatchesLabel={words.swatches}
            onChange={(body) => {
              editor.edit((page) => withLook(page, ids, { body }), { group: 'body' });
            }}
          />
        </>
      ) : null}
    </section>
  );
}
