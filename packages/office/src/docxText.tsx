/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useState, type ReactNode } from '#jsx';

import type { WordDocument } from './document';
import { noteId, placeId, signId } from './docxIds';
import type { Inline, TextLook } from './wordModel';
import type { OfficeWords } from './words';

import s from './office.module.css';

/** What every part of a document needs to be drawn. */
export type DocxView = {
  document: WordDocument;
  words: OfficeWords;
  /** Begins the ids of this viewer: a page can have several. */
  id: string;
};

type LinkEvent = { preventDefault: () => void; currentTarget: EventTarget | null };

/** Brings a place of the document into sight by its id, and the keyboard to it. */
function goTo(from: EventTarget | null, id: string): void {
  if (!(from instanceof Element)) return;
  const root = from.getRootNode();
  const target = (root instanceof ShadowRoot ? root : document).querySelector<HTMLElement>(
    `#${CSS.escape(id)}`,
  );
  if (target === null) return;
  if (!target.matches('a')) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'center' });
}

/** A link to a place in the document. The address of the page stays as it is. */
export function PlaceLink(props: { to: string; id?: string; label?: string; children: ReactNode }) {
  const { to, id, label, children } = props;
  return (
    <a
      id={id}
      href={`#${encodeURIComponent(to)}`}
      aria-label={label}
      onClick={(event: LinkEvent) => {
        event.preventDefault();
        goTo(event.currentTarget, to);
      }}
    >
      {children}
    </a>
  );
}

function Picture({ view, inline }: { view: DocxView; inline: Inline & { type: 'picture' } }) {
  const { part, alt, width, height } = inline;
  const { pictures } = view.document;
  const [src, setSrc] = useState<string | false | undefined>(
    part === undefined ? false : undefined,
  );
  useEffect(() => {
    if (part === undefined) return undefined;
    let isOver = false;
    const load = async (): Promise<void> => {
      const url = await pictures.get(part);
      if (!isOver) setSrc(url ?? false);
    };
    void load();
    return () => {
      isOver = true;
    };
  }, [part, pictures]);
  if (src === false) return <Missing what={view.words.noPicture} alt={alt} />;
  return (
    <img
      className={s['picture']}
      src={src}
      alt={alt === '' ? view.words.picture : alt}
      width={width}
      height={height}
      decoding="async"
    />
  );
}

/** Stands for what cannot be shown, with what the file says about it. */
function Missing({ what, alt }: { what: string; alt: string }) {
  return (
    <span className={s['missing']} data-aside="">
      {alt === '' ? what : `${what}: ${alt}`}
    </span>
  );
}

function styleOf(look: TextLook): Record<string, string> | undefined {
  const lines = [look.underline === true && 'underline', look.strike === true && 'line-through'];
  const line = lines.filter((name) => name !== false).join(' ');
  const style = {
    ...(look.bold === undefined ? {} : { fontWeight: look.bold ? '700' : '400' }),
    ...(look.italic === true ? { fontStyle: 'italic' } : {}),
    ...(line === '' ? {} : { textDecoration: line }),
    ...(look.color === undefined ? {} : { color: look.color }),
    ...(look.fill === undefined ? {} : { backgroundColor: look.fill }),
    ...(look.size === undefined
      ? {}
      : { fontSize: `${Math.round(look.size * (look.shift === undefined ? 100 : 70)) / 100}px` }),
    ...(look.caps === true ? { textTransform: 'uppercase' } : {}),
  };
  return Object.keys(style).length === 0 ? undefined : style;
}

function Text({ text, look }: { text: string; look: TextLook }) {
  const style = styleOf(look);
  if (look.shift === 'super') return <sup style={style}>{text}</sup>;
  if (look.shift === 'sub') return <sub style={style}>{text}</sub>;
  return style === undefined ? <>{text}</> : <span style={style}>{text}</span>;
}

function One({ inline, view }: { inline: Inline; view: DocxView }) {
  switch (inline.type) {
    case 'text': {
      return <Text text={inline.text} look={inline.look} />;
    }
    case 'tab': {
      return <span className={s['tab']}>{'\t'}</span>;
    }
    case 'ruby': {
      return (
        <ruby>
          <Inlines inlines={inline.base} view={view} />
          <rt data-aside="">{inline.over}</rt>
        </ruby>
      );
    }
    case 'picture': {
      return <Picture inline={inline} view={view} />;
    }
    case 'drawing': {
      return <Missing what={view.words.noDrawing} alt={inline.alt} />;
    }
    case 'note': {
      return (
        <sup data-aside="">
          <PlaceLink
            to={noteId(view.id, inline.note)}
            id={signId(view.id, inline.note)}
            label={view.words.note(inline.note + 1)}
          >
            {inline.note + 1}
          </PlaceLink>
        </sup>
      );
    }
    case 'link': {
      const children = <Inlines inlines={inline.children} view={view} />;
      const place = view.document.places.get(inline.to ?? '');
      if (inline.href !== undefined)
        return (
          <a href={inline.href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        );
      return place === undefined ? (
        children
      ) : (
        <PlaceLink to={placeId(view.id, place)}>{children}</PlaceLink>
      );
    }
    case 'break':
  }
  return <br />;
}

export function Inlines({ inlines, view }: { inlines: readonly Inline[]; view: DocxView }) {
  return (
    <>
      {inlines.map((inline, at) => (
        // oxlint-disable-next-line react/no-array-index-key -- a document that is read once and never changes
        <One key={at} inline={inline} view={view} />
      ))}
    </>
  );
}
