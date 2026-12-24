/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { PaletteIcon } from '#icons';
import { useEffect, useId, useRef } from '#jsx';

import { cx } from '../../src/dom';
import { Icon } from '../icon';
import { ColorInput } from './colorInput';
import { ColorGroup, ColorSlider } from './colorParts';
import { parseCode } from './colorSpaces';
import { ColorPlane } from './colorSurface';
import type { ColorSwatch } from './colorSwatches';
import { useWords } from './context';
import { ICON_COLORS, TEXT_COLOR } from './iconList';
import { AUTO, holdPopover } from './popup';

import m from '../../src/motion.module.css';
import p from './colorPopover.module.css';
import s from './iconPicker.module.css';

const isSame = (a: string, b: string): boolean => (parseCode(a) ?? a) === (parseCode(b) ?? b);

/** The button with a panel to make any color in. */
function OtherColor({
  color,
  isOn,
  onColor,
}: Pick<Props, 'color' | 'onColor'> & { isOn: boolean }) {
  const { otherColor } = useWords().iconPicker;
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current === null ? undefined : holdPopover(ref.current, 'end')), []);
  // The browser opens it, gives the focus back, and tells screen readers that the button opens it
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: id };
  return (
    <span className={p['anchor']}>
      <button
        {...opener}
        className={cx(s['other'], isOn && s['is-on'])}
        type="button"
        title={otherColor}
        aria-label={isOn ? `${otherColor}: ${color}` : otherColor}
      >
        <span className={s['chip']} style={isOn ? { backgroundColor: color } : {}}>
          {isOn ? null : <Icon name={PaletteIcon} size="s" />}
        </span>
      </button>
      <div
        {...AUTO}
        ref={ref}
        className={cx(p['panel'], m['pops'])}
        id={id}
        role="dialog"
        aria-label={otherColor}
      >
        <ColorGroup
          label={otherColor}
          value={parseCode(color) ?? ICON_COLORS[0].value}
          onChange={onColor}
        >
          <ColorPlane />
          <ColorSlider channel="hue" />
          <ColorInput />
        </ColorGroup>
      </div>
    </span>
  );
}

type Props = {
  /** As it was given: a code, any other CSS color, or `TEXT_COLOR`. */
  color: string;
  onColor: (color: string) => void;
  swatches: readonly ColorSwatch[];
  anyColor: boolean;
};

/** The colors of the icon picker: that of the text, a few to take with one press, and any other. */
export function IconColors({ color, onColor, swatches, anyColor }: Props) {
  const words = useWords().iconPicker;
  const name = useId();
  const all = [{ value: TEXT_COLOR, title: words.textColor }, ...swatches];
  const isListed = all.some(({ value }) => isSame(value, color));
  return (
    <div className={s['colors']}>
      <span className={s['swatches']} role="radiogroup" aria-label={words.color}>
        {all.map(({ value, title }) => (
          <label key={value} className={s['swatch']} title={title}>
            <input
              type="radio"
              name={name}
              value={value}
              checked={isSame(value, color)}
              aria-label={title}
              onChange={() => onColor(value)}
            />
            <span className={s['chip']} style={{ backgroundColor: value }} />
          </label>
        ))}
      </span>
      {anyColor ? <OtherColor color={color} isOn={!isListed} onColor={onColor} /> : null}
    </div>
  );
}
