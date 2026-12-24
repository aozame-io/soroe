/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { EllipsisIcon, PlusIcon, TrashIcon } from '#icons';
import { useEffect, useRef, useState } from '#jsx';
import { Menu, MenuItem, ToolButton } from '#soroe-ui';

import { dragIn } from './dragIn';
import { drawSvg } from './draw/svg';
import type { Stage } from './editor/stage';
import { filesOf, type FieldEvent, type PressEvent } from './events';
import { readLibrary, writeLibrary, type OwnShape } from './file/library';
import { readDrawio } from './file/read';
import { plain, type Thing } from './model';
import { saveText } from './save';
import type { DiagramWords } from './words';

import s from './palette.module.css';

type Read = { readonly things: readonly Thing[]; readonly picture: string };
const NOTHING: Read = { things: [], picture: '' };
async function opened(drawing: string): Promise<Read> {
  try {
    const diagram = await readDrawio(drawing);
    return {
      things: (diagram.pages[0]?.things ?? []).filter((thing) => thing.kind !== 'layer'),
      picture: `data:image/svg+xml,${encodeURIComponent(drawSvg(diagram, { margin: 2 }))}`,
    };
  } catch {
    // The app keeps the shapes, and gave a text that is no drawing
    return NOTHING;
  }
}

type OneProps = {
  shape: OwnShape;
  stage: () => Stage | undefined;
  words: DiagramWords;
  onAdded: () => void;
  onRemove: () => void;
};
function OneShape({ shape, stage, words, onAdded, onRemove }: OneProps) {
  const [read, setRead] = useState<Read>(NOTHING);
  useEffect(() => {
    let isNow = true;
    const open = async (): Promise<void> => {
      const next = await opened(shape.drawing);
      if (isNow) setRead(next);
    };
    void open();
    return () => {
      isNow = false;
    };
  }, [shape.drawing]);
  return (
    <li className={s['own']}>
      <button
        type="button"
        className={s['own-shape']}
        title={shape.name}
        disabled={read.things.length === 0}
        onPointerDown={(event: PressEvent) => dragIn(event, stage, read.things)}
        onClick={() => {
          stage()?.commands.stamp(read.things);
          onAdded();
        }}
      >
        <span className={s['own-picture']}>
          {read.picture === '' ? null : <img src={read.picture} alt="" draggable={false} />}
        </span>
        <span className={s['own-name']}>{shape.name}</span>
      </button>
      <ToolButton icon={<TrashIcon />} label={words.removeShape(shape.name)} onClick={onRemove} />
    </li>
  );
}

export type OwnShapesProps = {
  shapes: readonly OwnShape[];
  onChange: (shapes: readonly OwnShape[]) => void;
  stage: () => Stage | undefined;
  words: DiagramWords;
  /** The name of the library that is downloaded. */
  name: string;
  onAdded: () => void;
  /** The chosen file is no library. */
  onFailed: () => void;
};

/** Shapes that the reader kept: below the others, to be put on the page like them. */
export function OwnShapes(props: OwnShapesProps) {
  const { shapes, onChange, stage, words, name, onAdded, onFailed } = props;
  const fileRef = useRef<HTMLInputElement>(null);
  const latestRef = useRef({ shapes, onChange });
  useEffect(() => {
    latestRef.current = { shapes, onChange };
  });
  const change = (next: readonly OwnShape[]): void => {
    // The effect above comes a moment after the change is drawn
    latestRef.current.shapes = next;
    latestRef.current.onChange(next);
  };
  const keep = (): void => {
    const now = stage();
    const drawing = now?.commands.copied();
    if (now === undefined || drawing === undefined) return;
    const text = now.editor
      .chosen()
      .map((thing) => plain(thing.text).replaceAll('\n', ' ').trim())
      .find((one) => one !== '');
    change([...shapes, { name: text ?? words.ownShapeName(shapes.length + 1), drawing }]);
  };
  const open = async ([file]: readonly File[]): Promise<void> => {
    if (file === undefined) return;
    try {
      const more = await readLibrary(await file.text());
      // Others may have been kept or removed while it was read
      change([...latestRef.current.shapes, ...more]);
    } catch {
      onFailed();
    }
  };
  const download = async (): Promise<void> => {
    saveText(await writeLibrary(shapes), `${name}.xml`, 'application/xml');
  };
  return (
    <section className={s['owns']} aria-label={words.ownShapes}>
      <div className={s['head']}>
        <h3 className={s['title']}>{words.ownShapes}</h3>
        <ToolButton
          icon={<PlusIcon />}
          label={words.keepShape}
          disabled={stage()?.editor.selection().length === 0}
          onClick={keep}
        />
        <Menu label={words.ownShapesMenu} icon={<EllipsisIcon />}>
          <MenuItem title={words.openLibrary} onClick={() => fileRef.current?.click()} />
          {shapes.length === 0 ? null : (
            <MenuItem
              title={words.downloadLibrary}
              onClick={() => {
                void download();
              }}
            />
          )}
        </Menu>
      </div>
      {shapes.length === 0 ? (
        <p className={s['none']}>{words.noOwnShapes}</p>
      ) : (
        <ul className={s['own-list']}>
          {shapes.map((shape, at) => (
            <OneShape
              // Two may have the same name and drawing
              // eslint-disable-next-line react/no-array-index-key
              key={at}
              shape={shape}
              stage={stage}
              words={words}
              onAdded={onAdded}
              onRemove={() => change(shapes.filter((other) => other !== shape))}
            />
          ))}
        </ul>
      )}
      <input
        ref={fileRef}
        type="file"
        accept=".xml,.drawio"
        hidden
        onChange={(event: FieldEvent) => {
          void open(filesOf(event));
        }}
      />
    </section>
  );
}
