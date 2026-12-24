/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { Choice } from '#soroe-ui';

import type { Editor } from './editor/editor';
import { withLine } from './editor/edits';
import { placedAt, turnedTo } from './editor/sizes';
import { ChooseRow, ColorRow, NumberRow } from './fields';
import { ARROW_KEYS, arrowOf, keyOfArrow } from './looks';
import type { Line, Page, Shape } from './model';
import { swatchesOf } from './swatches';
import type { DiagramWords } from './words';

import s from './panel.module.css';

export type PanelProps = { editor: Editor; words: DiagramWords };
export type SomeProps = PanelProps & { ids: readonly string[] };

/** Where one shape is, and how large. */
export function PlacePart({ editor, words, shape }: PanelProps & { shape: Shape }) {
  const placed = editor.scene().placed.get(shape.id);
  if (placed === undefined) return null;
  const { box } = placed;
  const row = (name: 'x' | 'y' | 'width' | 'height') => (
    <NumberRow
      label={words[name]}
      value={box[name]}
      {...(name === 'x' || name === 'y' ? {} : { min: 1 })}
      onChange={(value) => {
        editor.edit((page) => placedAt(page, new Map([[shape.id, { ...box, [name]: value }]])), {
          group: `${shape.id} ${name}`,
        });
      }}
    />
  );
  return (
    <section className={s['part']} aria-label={words.place}>
      <h3 className={s['title']}>{words.place}</h3>
      <div className={s['pairs']}>
        {row('x')}
        {row('y')}
        {row('width')}
        {row('height')}
        <NumberRow
          label={words.rotation}
          value={placed.rotation}
          unit="°"
          onChange={(angle) => {
            editor.edit((page) => turnedTo(page, [shape.id], angle), { group: `${shape.id} turn` });
          }}
        />
      </div>
    </section>
  );
}

const FLOWS = ['dash', 'dot', 'ring'] as const;
const ROUTES = ['straight', 'orthogonal', 'around'] as const;

/** The way of lines, and what stands at their ends. */
export function LinePart({ editor, words, ids, line }: SomeProps & { line: Line }) {
  const set = (change: Partial<Line>): void => {
    editor.edit((page) => withLine(page, ids, change));
  };
  const arrows = ARROW_KEYS.map((key) => [key, words.arrowNames[key] ?? key] as const);
  const route = line.curved ? 'curved' : line.route;
  const known = (value: string): (readonly [string, string])[] =>
    ARROW_KEYS.includes(value) ? arrows : [...arrows, [value, value]];
  return (
    <section className={s['part']} aria-label={words.connector}>
      <h3 className={s['title']}>{words.connector}</h3>
      <ChooseRow
        label={words.route}
        value={route}
        options={[
          ['around', words.routes.around],
          ['orthogonal', words.routes.orthogonal],
          ['straight', words.routes.straight],
          ['curved', words.routes.curved],
        ]}
        onChange={(to) =>
          set({
            curved: to === 'curved',
            route: ROUTES.find((one) => one === to) ?? 'orthogonal',
          })
        }
      />
      {(['start', 'end'] as const).map((end) => (
        <ChooseRow
          key={end}
          label={end === 'start' ? words.lineStart : words.lineEnd}
          value={keyOfArrow(line[end])}
          options={known(keyOfArrow(line[end]))}
          onChange={(key) => set({ [end]: arrowOf(key, line[end]) })}
        />
      ))}
      <ChooseRow
        label={words.flow}
        value={line.flow?.as ?? 'none'}
        options={[
          ['none', words.flows.none],
          ['dash', words.flows.dash],
          ['dot', words.flows.dot],
          ['ring', words.flows.ring],
        ]}
        onChange={(to) => {
          const as = FLOWS.find((one) => one === to);
          // The time means something else for each of them, so it does not go over to another
          set({ flow: as && { as, reverse: line.flow?.reverse ?? false } });
        }}
      />
      {line.flow === undefined ? null : (
        <Choice
          type="checkbox"
          checked={line.flow.reverse}
          onChange={(reverse: boolean) => set({ flow: line.flow && { ...line.flow, reverse } })}
        >
          {words.flowReverse}
        </Choice>
      )}
    </section>
  );
}

/** The page, while nothing on it is chosen. */
export function PagePart({ editor, words, math }: PanelProps & { math: boolean }) {
  const page = editor.page();
  const set = (change: Partial<Page>, group?: string): void => {
    editor.edit((now) => ({ ...now, ...change }), group === undefined ? {} : { group });
  };
  return (
    <section className={s['part']} aria-label={words.page}>
      <h3 className={s['title']}>{words.page}</h3>
      <Choice type="checkbox" checked={page.grid} onChange={(grid: boolean) => set({ grid })}>
        {words.grid}
      </Choice>
      <Choice
        type="checkbox"
        checked={editor.state().whitePaper}
        onChange={(whitePaper: boolean) => editor.set({ whitePaper })}
      >
        {words.whitePaper}
      </Choice>
      {math ? (
        <Choice
          type="checkbox"
          checked={page.math === true}
          onChange={(on: boolean) => set({ math: on ? true : undefined })}
        >
          {words.formulas}
        </Choice>
      ) : null}
      <NumberRow
        label={words.gridSize}
        value={page.gridSize}
        min={1}
        max={200}
        onChange={(gridSize) => set({ gridSize }, 'grid')}
      />
      <ColorRow
        label={words.background}
        value={page.background}
        standard="#ffffff"
        swatches={swatchesOf(words.colorNames)}
        swatchesLabel={words.swatches}
        onChange={(background) => set({ background }, 'background')}
      />
    </section>
  );
}
