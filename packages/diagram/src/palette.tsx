/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ImageIcon, TypeIcon } from '#icons';
import { useRef, useState } from '#jsx';
import { Accordion, Disclosure, SearchField, Tool } from '#soroe-ui';

import { dragIn } from './dragIn';
import { PICTURES } from './editor/pictures';
import type { Stage } from './editor/stage';
import { stampOf } from './editor/templates';
import { filesOf, valueOf, type FieldEvent, type PressEvent } from './events';
import { OFFERED, shapesFor } from './offered';
import { ShapeIcon } from './shapeIcon';
import type { DiagramWords } from './words';

import s from './palette.module.css';

type OfferProps = {
  stage: () => Stage | undefined;
  words: DiagramWords;
  /** Shapes were put on the page by a press. */
  onAdded: () => void;
};
export type PaletteProps = OfferProps & {
  /** Files were chosen to be put on the page as pictures. */
  onPictures: (files: readonly File[]) => void;
};

function OfferedShape({ shape, stage, words, onAdded }: OfferProps & { shape: string }) {
  const name = words.shapeNames[shape] ?? shape;
  return (
    <Tool
      className={s['shape']}
      title={name}
      aria-label={name}
      onPointerDown={(event: PressEvent) => dragIn(event, stage, stampOf(shape, name))}
      onClick={() => {
        const what = stampOf(shape, name);
        if (typeof what === 'string') stage()?.commands.addToMiddle(what);
        else stage()?.commands.stamp(what);
        onAdded();
      }}
    >
      {shape === 'text' ? <TypeIcon /> : <ShapeIcon shape={shape} />}
    </Tool>
  );
}

function PictureButton({ words, onPictures }: Pick<PaletteProps, 'words' | 'onPictures'>) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <Tool
        className={s['shape']}
        title={words.picture}
        aria-label={words.picture}
        onClick={() => fileRef.current?.click()}
      >
        <ImageIcon />
      </Tool>
      <input
        ref={fileRef}
        type="file"
        accept={PICTURES}
        multiple
        hidden
        onChange={(event: FieldEvent) => onPictures(filesOf(event))}
      />
    </>
  );
}

/** The shapes to put on the page: a press puts one in the middle, a mouse drags one to its place. */
export function Palette({ stage, words, onAdded, onPictures }: PaletteProps) {
  const [wanted, setWanted] = useState('');
  const offer = { stage, words, onAdded };
  const found = wanted.trim() === '' ? undefined : shapesFor(wanted, words);
  return (
    <div>
      <div className={s['find']}>
        <SearchField
          aria-label={words.findShape}
          placeholder={words.findShape}
          onInput={(event: FieldEvent) => setWanted(valueOf(event))}
        />
      </div>
      {found === undefined ? null : (
        <div className={s['palette']}>
          {found.map((shape) => (
            <OfferedShape key={shape} shape={shape} {...offer} />
          ))}
        </div>
      )}
      <p className={s['nothing']} role="status">
        {found?.length === 0 ? words.noShape : ''}
      </p>
      {found === undefined ? (
        <div className={s['kinds']}>
          <Accordion>
            {OFFERED.map(([kind, shapes]) => (
              <Disclosure
                key={kind}
                title={words.shapeKinds[kind]}
                level={3}
                open={kind === 'general'}
              >
                <div className={s['kind']}>
                  {shapes.map((shape) => (
                    <OfferedShape key={shape} shape={shape} {...offer} />
                  ))}
                  {kind === 'general' ? (
                    <PictureButton words={words} onPictures={onPictures} />
                  ) : null}
                </div>
              </Disclosure>
            ))}
          </Accordion>
        </div>
      ) : null}
    </div>
  );
}
