/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useMemo, useRef, useState } from '#jsx';
import { useLocale } from '#soroe-ui';

import { cx, styleOf } from './cx';
import { light } from './data/light';
import { insetsOf } from './geo/insets';
import { discOf, parallelsOf } from './geo/project';
import { rimOf } from './geo/round';
import { drawShapes } from './geo/shapes';
import { paintOf, writerOf, type MapRow } from './paint';
import { DataTable, Legend, Tip, ZoomTools, type TipAt } from './parts';
import { Plot, type PlotShape } from './plot';
import type { WorldMapProps } from './props';
import { useMapEvents } from './useMapEvents';
import { useTurn } from './useTurn';
import { useView } from './useView';
import { centerOf, focusOn, frameBox, idsOf, regionOf, shaped, tiltOf } from './view';
import { namerOf, textIn, wordsOf } from './words';

// The chart colors, which are no class
import './colors.module.css';
import s from './map.module.css';

/** A map without data: the same list every time. */
const NO_ROWS: readonly MapRow[] = [];

const listOf = (selected: string | readonly string[] | undefined): readonly string[] => {
  if (selected === undefined) return [];
  return typeof selected === 'string' ? [selected] : selected;
};

/**
 * A map of the world whose countries are colored by what you know about them: by a number (`value`),
 * by a kind (`category`), or each with a color of its own (`color`). Countries are named by their
 * ISO 3166-1 code (`JP`), and their names are written in the language of the page.
 *
 * `focus` puts a part of the world, some countries or one country in the frame, and `center` says
 * which meridian is in the middle. The numbers are also in the table below, which is what the map
 * says to those who do not see it; each country can be reached with the keyboard.
 */
export function WorldMap({
  label,
  data = NO_ROWS,
  country = 'country',
  value,
  category,
  color,
  categories,
  steps = 5,
  tone,
  format,
  patterns = false,
  legend = true,
  table = true,
  tableLabel,
  countryLabel,
  valueLabel,
  categoryLabel,
  names,
  selected,
  onSelect,
  focus: asked,
  fit = 'all',
  only = false,
  center,
  aspect,
  map = light,
  projection = map.projection ?? 'equal-earth',
  markers = 'data',
  zoom = false,
  turn = zoom,
  maxZoom = 8,
  className,
  ...own
}: WorldMapProps) {
  const locale = useLocale(own.locale);
  const words = wordsOf(locale);
  const uid = useId().replaceAll(/[^\w-]/gu, '');
  const figureRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [point, setPoint] = useState<TipAt | null>(null);
  const [quiet, setQuiet] = useState<string | null>(null);
  // A page without script has a native tooltip on each shape; with script, the map shows its own
  const [isLive, setIsLive] = useState(false);
  useEffect(() => setIsLive(true), []);

  const isRound = discOf(projection) !== undefined;
  const focus = focusOn(map, asked, isRound);
  const isTurning = isRound && turn;
  const start = { lon: centerOf(map, center, focus), lat: tiltOf(map, center, focus) };
  const globe = useTurn(start, projection, isTurning, svgRef);
  const { lon: middle, lat: tilt } = globe.middle;
  // What the app puts in focus is where it really is, and so is all of a globe
  const hasInsets = asked === undefined && !isRound;
  const insets = useMemo(
    () => (hasInsets ? insetsOf(map, projection, middle) : []),
    [hasInsets, map, projection, middle],
  );
  const drawn = useMemo(
    () => drawShapes(map, projection, middle, tilt, insets),
    [map, projection, middle, tilt, insets],
  );
  // The frame stays while the globe turns in it: it is fitted to where the globe began
  const isFitted = isTurning && idsOf(focus) !== null;
  const begun = useMemo(
    () => (isFitted ? drawShapes(map, projection, start.lon, start.lat) : null),
    [isFitted, map, projection, start.lon, start.lat],
  );
  const parallels = parallelsOf(map.frame);
  const natural = frameBox(begun ?? drawn, projection, start.lon, focus, fit, start.lat, parallels);
  const frame = shaped(natural, aspect ?? Math.max(1, natural.width / natural.height));
  const view = useView(frame, maxZoom, zoom, svgRef, isTurning);

  const paint = paintOf({
    data,
    country,
    value,
    category,
    color,
    categories,
    steps,
    tone,
    write: writerOf(locale, format),
  });
  const nameOf = namerOf(locale, names);
  const [ids, region] = [idsOf(focus), regionOf(focus)];
  const shapes: PlotShape[] = drawn
    .filter((shape) => {
      if (shape.path === '') return false;
      if (!only) return true;
      return ids === null ? region === null || shape.region === region : ids.includes(shape.id);
    })
    .map((shape) => {
      const painted = paint.shapes.get(shape.id);
      const known = [painted?.kindText, painted?.valueText].filter((text) => text !== undefined);
      const name = nameOf(shape);
      const about = known.length === 0 && data.length > 0 ? [words.noData] : known;
      const said = [name, about.join(', ')].filter(Boolean).join(': ');
      const { id, region: part, path, pieces } = shape;
      return { id, region: part, path, pieces, name, painted, said };
    });
  const byId = new Map(shapes.map((shape) => [shape.id, shape]));
  const first = shapes.find(({ painted }) => painted !== undefined) ?? shapes[0];
  const chosen = listOf(selected);
  const tabStop =
    [current, chosen[0]].find((id) => id !== null && id !== undefined && byId.has(id)) ?? first?.id;

  const place = (id: string): readonly [number, number] | undefined =>
    byId.get(id)?.pieces[0]?.middle;
  const focusedAt = focused === null ? undefined : place(focused);
  // What was done last says where the tip is: the pointer on a country, or the focus moved to one
  const tip: TipAt | null =
    point ??
    (focused !== null && focusedAt !== undefined
      ? {
          id: focused,
          x: (focusedAt[0] - view.box.x) / view.box.width,
          y: (focusedAt[1] - view.box.y) / view.box.height,
        }
      : null);
  const tipShape = tip === null || tip.id === quiet ? undefined : byId.get(tip.id);

  // One shape is the stop of the Tab key, and the arrow keys go on from it. The attribute is set on
  // the elements: in SVG its name is `tabindex`, which the frameworks write in different ways
  useEffect(() => {
    for (const one of figureRef.current?.querySelectorAll<SVGElement>('[role][data-id]') ?? [])
      one.setAttribute('tabindex', one.dataset['id'] === tabStop ? '0' : '-1');
  });

  useMapEvents(figureRef, {
    places: shapes.flatMap(({ id, pieces }) =>
      pieces[0] === undefined ? [] : [{ id, x: pieces[0].middle[0], y: pieces[0].middle[1] }],
    ),
    names: shapes.map(({ id, name }) => ({ id, name: name ?? id })),
    current: tabStop ?? null,
    onPoint: (at) => {
      setQuiet((was) => (at?.id === was ? was : null));
      setPoint(at);
    },
    onFocus: (id) => {
      setFocused(id);
      if (id === null) return;
      setPoint(null);
      setQuiet(null);
      setCurrent(id);
      const at = place(id);
      if (at !== undefined && isTurning) globe.face(at);
      else if (at !== undefined && zoom) view.show(at);
    },
    onChoose: (id) => {
      setCurrent(id);
      onSelect?.(id, paint.shapes.get(id)?.row);
    },
    onQuiet: setQuiet,
    onZoom: zoom
      ? (how) => {
          if (how === 'all') view.reset();
          else view.zoom(how === 'in' ? 1.6 : 1 / 1.6);
        }
      : undefined,
  });

  const rows = data.flatMap((row) => {
    const id = row[country];
    const painted = typeof id === 'string' ? paint.shapes.get(id) : undefined;
    if (typeof id !== 'string' || painted === undefined) return [];
    return [
      {
        id,
        name: nameOf(drawn.find((one) => one.id === id) ?? { id }),
        value: painted.valueText ?? '',
        kind: painted.kindText ?? '',
      },
    ];
  });
  const numbers = (
    <DataTable
      label={label}
      heads={{
        country:
          countryLabel ?? textIn(locale, map.heading) ?? map.heading?.['en'] ?? words.country,
        value: value === undefined ? undefined : (valueLabel ?? words.value),
        kind: category === undefined ? undefined : (categoryLabel ?? words.category),
      }}
      rows={rows}
    />
  );
  const hasPatterns = patterns && !paint.isSteps && paint.legend.length > 0;
  const { box } = view;
  return (
    <figure ref={figureRef} className={cx(s['map'], className)} aria-label={label}>
      {legend && paint.legend.length > 0 ? (
        <Legend
          entries={paint.legend}
          isSteps={paint.isSteps}
          uid={hasPatterns ? uid : undefined}
        />
      ) : null}
      <div
        className={cx(
          s['plot'],
          isRound && s['is-round'],
          isTurning && s['is-turning'],
          zoom && s['is-zoomable'],
          view.isZoomed && s['is-zoomed'],
        )}
        style={styleOf({ '--aspect': (frame.width / frame.height).toFixed(4) })}
      >
        <svg
          ref={svgRef}
          className={s['sheet']}
          viewBox={[box.x, box.y, box.width, box.height].map((n) => n.toFixed(1)).join(' ')}
          data-plot={view.isZoomed ? 'zoomed' : ''}
        >
          {isRound ? (
            <path d={rimOf(projection)} className={s['globe']} aria-hidden="true" />
          ) : null}
          <Plot
            label={label}
            shapes={shapes}
            insets={insets.map((inset) => inset.box)}
            view={box}
            ringed={[focused, tip?.id].filter((id) => id !== null && id !== undefined)}
            selected={chosen}
            isSelectable={onSelect !== undefined}
            patterns={
              hasPatterns ? { uid, fills: paint.legend.map(({ fill }) => fill) } : undefined
            }
            markers={markers}
            hasTitles={!isLive}
          />
          {isRound ? <path d={rimOf(projection)} className={s['rim']} aria-hidden="true" /> : null}
        </svg>
        {tip === null || tipShape === undefined ? null : (
          <Tip
            at={tip}
            name={tipShape.name ?? tipShape.id}
            lines={tipShape.said.split(': ').slice(1)}
          />
        )}
        {zoom ? <ZoomTools words={words} isZoomed={view.isZoomed} /> : null}
      </div>
      {data.length === 0 ? null : table ? (
        <details>
          <summary className={s['summary']}>{tableLabel ?? words.table}</summary>
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a wide table can be moved with the keyboard too */}
          <div className={s['scroll']} role="region" aria-label={label} tabIndex={0}>
            {numbers}
          </div>
        </details>
      ) : (
        <div className={s['hidden']}>{numbers}</div>
      )}
    </figure>
  );
}
