/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { svg } from '#icons/svg';
import { useLayoutEffect, useState } from '#jsx';

import { drawingOf, iconStyleVars, type IconValue } from './iconList';
import { drawingsHere, loadDrawings, type IconDrawings } from './iconLoad';

export type PickedIconProps = IconValue & {
  /** The width and the height: pixels, or a CSS length. Left out, it is as large as the text around it. */
  size?: number | string;
  /** The name for screen readers, for an icon that says something by itself. */
  label?: string;
  className?: string;
};

/**
 * Draws an icon by its name: the one that was chosen in an `IconPicker`, with its style and its color.
 * The drawings load when the first one shows, and until then its place is empty. For an icon that you
 * know while you write the app, import it from `@soroe/icons`: that is one drawing, not all of them.
 */
export function PickedIcon({ name, iconStyle, color, size, label, className }: PickedIconProps) {
  const [drawings, setDrawings] = useState<IconDrawings | undefined>(undefined);
  // Before the page is painted, so that nothing flickers once they are loaded. Not while it is drawn:
  // a server has none, and the browser has to start from what the server wrote
  useLayoutEffect(() => {
    let isShown = true;
    const load = async (): Promise<void> => {
      try {
        const loaded = await loadDrawings();
        if (isShown) setDrawings(loaded);
      } catch {
        // Its place stays empty. The next one that shows tries again
      }
    };
    const loaded = drawingsHere();
    if (loaded === undefined) void load();
    else setDrawings(loaded);
    return () => {
      isShown = false;
    };
  }, []);
  const key = drawingOf(name);
  const drawn = svg(
    drawings?.LINE[key] ?? '',
    {
      ...(size === undefined ? {} : { size }),
      ...(color === undefined ? {} : { color }),
      ...(label === undefined ? {} : { label }),
      ...(className === undefined ? {} : { className }),
      ...(iconStyle === undefined ? {} : { style: iconStyleVars(iconStyle) }),
    },
    false,
    drawings?.SOLID[key],
  );
  // The frameworks do not agree on what a function may return, but on what is in a tag
  return <>{drawn}</>;
}
