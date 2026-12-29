/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Zoom in, zoom out, and the zoom there is now, which a press takes back to where it started. */
import { ResetIcon, ZoomInIcon, ZoomOutIcon } from '#ui/icons';
import { Tool } from '#ui/jsx';

import { t } from '../../i18n';
import { shownZoom } from '../canvas/canvasSize';
import { onGridList, resizeGrid } from '../canvas/grid';
import { hasSize } from '../canvas/viewportResize';
import { Icon } from '../icon';
import { stepZoom } from '../layout';
import { onGrid } from '../storyOnly';

import s from './tools.module.css';

export function ZoomTools() {
  const grid = onGrid();
  // A list has no cells to size
  const off = onGridList();
  const step = grid ? resizeGrid : stepZoom;
  const percent = Math.round(shownZoom() * 100);
  const text = `${String(percent)}%`;
  const reset = hasSize() && !grid ? t('Fit into the canvas') : t('Reset zoom');
  const name = grid ? reset : `${reset}: ${text}`;
  // Not `aria-pressed`: the color says which way the zoom is, and pressing goes on that way
  return (
    <>
      <Tool
        aria-label={t('Zoom in')}
        title={t('Zoom in')}
        active={!grid && percent > 100}
        disabled={off}
        onClick={() => step(1)}
      >
        <Icon name={ZoomInIcon} size="l" />
      </Tool>
      <Tool
        aria-label={t('Zoom out')}
        title={t('Zoom out')}
        active={!grid && percent < 100}
        disabled={off}
        onClick={() => step(-1)}
      >
        <Icon name={ZoomOutIcon} size="l" />
      </Tool>
      <Tool
        className={s['zoom']}
        aria-label={name}
        title={name}
        data-label={reset}
        disabled={off}
        onClick={() => step(0)}
      >
        <Icon name={ResetIcon} size="l" />
        {grid ? null : <span class={s['percent']}>{text}</span>}
      </Tool>
    </>
  );
}
