/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  PlusIcon,
  TrashIcon,
} from '#icons';
import { Tool, ToolButton } from '#soroe-ui';

import { ordered, patched, removed, withText } from './editor/edits';
import { layersOf, movedToLayer, withLayer } from './editor/layers';
import { ChooseRow, TextRow } from './fields';
import type { PanelProps, SomeProps } from './formatParts';
import { plain, richOf, type Layer } from './model';
import { isOnLine } from './shapes/place';
import type { DiagramWords } from './words';

import s from './panel.module.css';

const nameOf = (layer: Layer, at: number, words: DiagramWords): string => {
  const name = plain(layer.text);
  return name === '' ? words.layerName(at + 1) : name;
};

/** The layers of the page, the front one first. The marked one takes what is drawn next. */
export function LayersPart({ editor, words }: PanelProps) {
  const layers = layersOf(editor.page());
  const now = editor.layer();
  const at = layers.findIndex(({ id }) => id === now);
  const layer = layers[at];
  const put = (id: string, change: { hidden?: boolean; locked?: boolean }): void => {
    // What cannot be seen or changed is not chosen either
    editor.edit((page) => patched(page, [id], (thing) => ({ ...thing, ...change })), {
      select: [],
    });
  };
  return (
    <section className={s['part']} aria-label={words.layers}>
      <h3 className={s['title']}>{words.layers}</h3>
      <ul className={s['layers']}>
        {layers
          .map((one, i) => ({ one, name: nameOf(one, i, words) }))
          .toReversed()
          .map(({ one, name }) => (
            <li key={one.id} className={s['layer']}>
              <Tool
                className={s['layer-name']}
                active={one.id === now}
                aria-current={one.id === now ? 'true' : undefined}
                onClick={() => editor.set({ layer: one.id })}
              >
                {name}
              </Tool>
              <ToolButton
                icon={one.hidden ? <EyeOffIcon /> : <EyeIcon />}
                label={words.hideLayer(name)}
                pressed={one.hidden}
                onClick={() => put(one.id, { hidden: !one.hidden })}
              />
              <ToolButton
                icon={<LockIcon />}
                label={words.lockLayer(name)}
                pressed={one.locked}
                onClick={() => put(one.id, { locked: !one.locked })}
              />
            </li>
          ))}
      </ul>
      {layer === undefined ? null : (
        <TextRow
          key={now}
          label={words.name}
          value={nameOf(layer, at, words)}
          onChange={(name) => {
            editor.edit((page) => withText(page, now, richOf(name)), { group: `name ${now}` });
          }}
        />
      )}
      <div className={s['tools']}>
        <ToolButton
          icon={<PlusIcon />}
          label={words.addLayer}
          onClick={() => {
            const made = withLayer(editor.page(), words.layerName(layers.length + 1));
            editor.edit(() => made.page);
            editor.set({ layer: made.id });
          }}
        />
        <ToolButton
          icon={<ArrowUpIcon />}
          label={words.layerUp}
          disabled={at === layers.length - 1}
          onClick={() => editor.edit((page) => ordered(page, [now], 'forward'))}
        />
        <ToolButton
          icon={<ArrowDownIcon />}
          label={words.layerDown}
          disabled={at < 1}
          onClick={() => editor.edit((page) => ordered(page, [now], 'backward'))}
        />
        <ToolButton
          icon={<TrashIcon />}
          label={words.removeLayer}
          disabled={layers.length < 2}
          onClick={() => editor.edit((page) => removed(page, [now]))}
        />
      </div>
    </section>
  );
}

/** Which layer the chosen things are on, where there is more than one. */
export function LayerRow({ editor, words, ids }: SomeProps) {
  const layers = layersOf(editor.page());
  const { family } = editor.scene();
  // A text on a line is where its line is
  let on = ids.flatMap((id) => family.byId.get(id) ?? []).find((thing) => !isOnLine(family, thing));
  while (on !== undefined && on.kind !== 'layer')
    on = on.parent === undefined ? undefined : family.byId.get(on.parent);
  if (layers.length < 2 || on === undefined) return null;
  return (
    <section className={s['part']}>
      <ChooseRow
        label={words.layer}
        value={on.id}
        options={layers.map((layer, i) => [layer.id, nameOf(layer, i, words)] as const)}
        onChange={(to) => editor.edit((page) => movedToLayer(page, ids, to))}
      />
    </section>
  );
}
