/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, useMemo, useState } from '#jsx';

import { Select, TextArea } from '../field';
import { useWords } from './context';
import type { FontInfo } from './fontFile';
import { lacking } from './fontText';
import { FormField } from './formField';
import { Slider } from './slider';

import s from './fontViewer.module.css';

type Values = Readonly<Record<string, number>>;

/** What is used of an event, which each framework types in its own way. */
type FieldEvent = { currentTarget: unknown };
const valueIn = ({ currentTarget }: FieldEvent): string =>
  currentTarget instanceof HTMLTextAreaElement || currentTarget instanceof HTMLSelectElement
    ? currentTarget.value
    : '';

/** The sizes the text is shown in, one below the other. */
const SIZES = [12, 16, 20, 28, 40, 56];
const px = (value: number): string => `${String(value)}px`;

/** The steps of an axis: whole numbers, and finer ones where it goes over a few only (`ital`: 0 to 1). */
const stepOf = (min: number, max: number): number => (max - min > 20 ? 1 : 0.01);

type Props = {
  /** What CSS calls the font. */
  family: string;
  info: FontInfo;
  /** The text to begin with. */
  start: string;
};

/** The font at work: a text of the reader's own, its size, and what can be changed in a variable font. */
export function FontSample({ family, info, start }: Props) {
  const words = useWords();
  const id = useId();
  const [text, setText] = useState(start);
  const [size, setSize] = useState(48);
  const [values, setValues] = useState<Values>(() =>
    Object.fromEntries(info.axes.map((axis) => [axis.tag, axis.default])),
  );
  const isOn = (style: { values: Values }): boolean =>
    info.axes.every(({ tag }) => style.values[tag] === values[tag]);
  const known = useMemo(() => new Set(info.characters), [info]);
  const lacks = info.read ? lacking(text, known) : [];
  const style = {
    fontFamily: family,
    fontVariationSettings:
      Object.entries(values)
        .map(([tag, value]) => `${JSON.stringify(tag)} ${String(value)}`)
        .join(', ') || 'normal',
  };
  return (
    <div className={s['sample']}>
      <TextArea
        className={s['field']}
        rows={2}
        aria-label={words.fontText}
        aria-describedby={`${id}-lacks`}
        value={text}
        onInput={(e: FieldEvent) => setText(valueIn(e))}
      />
      <div id={`${id}-lacks`} className={s['note']} role="status">
        {lacks.length === 0 ? null : words.fontLacks(lacks.join(' '))}
      </div>
      <div className={s['controls']}>
        <FormField label={words.fontSize}>
          {(control) => (
            <Slider {...control} min={8} max={200} value={size} format={px} onChange={setSize} />
          )}
        </FormField>
        {info.styles.length < 2 ? null : (
          <FormField label={words.fontStyles}>
            {(control) => (
              <Select
                {...control}
                value={String(info.styles.findIndex(isOn))}
                onChange={(e: FieldEvent) => {
                  const chosen = info.styles[Number(valueIn(e))];
                  if (chosen !== undefined) setValues(chosen.values);
                }}
              >
                {info.styles.some(isOn) ? null : <option value="-1">{words.fontOwnStyle}</option>}
                {info.styles.map(({ name }, i) => (
                  <option key={`${name}-${String(i)}`} value={String(i)}>
                    {name}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}
        {info.axes.map(({ tag, name, min, max }) => (
          <FormField key={tag} label={words.fontAxes[tag] ?? name}>
            {(control) => (
              <Slider
                {...control}
                min={min}
                max={max}
                step={stepOf(min, max)}
                value={values[tag] ?? min}
                onChange={(value) => setValues((before) => ({ ...before, [tag]: value }))}
              />
            )}
          </FormField>
        ))}
      </div>
      {/* The same text again, for the eye: a screen reader has it in the field */}
      <div aria-hidden="true">
        <p className={s['large']} dir="auto" style={{ ...style, fontSize: px(size) }}>
          {text}
        </p>
        <div className={s['sizes']}>
          {SIZES.map((own) => (
            <div key={own} className={s['line']}>
              <span className={s['size']}>{own}</span>
              <span className={s['text']} dir="auto" style={{ ...style, fontSize: px(own) }}>
                {text}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
