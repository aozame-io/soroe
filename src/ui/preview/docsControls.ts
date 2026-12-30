/**
 * The args table with controls of a docs page, as Storybook's `<Controls>` block: an edit renders the
 * story again on the page. `parameters.docs.controls` (or the block's props) has `include`, `exclude`
 * and `sort`; subcomponents get a (read-only) tab each.
 */
import { serializeArgs, serializeArgTypes } from '../../shared/channel/serialize';
import { isRecord } from '../../shared/guards';
import type { ArgTypes } from '../../shared/types';
import type { PreparedStory } from '../../story/run/compose';
import { keepWhileTyping, renderControls, type ControlsProps } from '../controls/controls';
import {
  argTypesTabs,
  noInputs,
  rowsOf,
  tableSettings,
  type TableSettings,
} from './argTypesTables';
import type { DocsPage } from './docs';
import { h } from './docsParts';
import { codeOf, withCode } from './written';

import s from './argsTable.module.css';

/** Tables made so far: two of the same story on a page must not share the ids of their inputs. */
let tables = 0;

function interactive(o: DocsPage, prepared: PreparedStory, argTypes: ArgTypes): HTMLElement {
  tables += 1;
  const idPrefix = `${prepared.id}-${tables}-`;
  const { controls } = prepared.parameters;
  const shown = serializeArgTypes(argTypes);
  const initialArgs = serializeArgs(prepared.initialArgs);
  const wrap = h('div', { class: s['args-controls'] });
  const draw = (): void => {
    const props: ControlsProps = {
      options: {
        expanded: true,
        presetColors: isRecord(controls) ? controls['presetColors'] : undefined,
      },
      args: serializeArgs(o.args.of(prepared)),
      code: codeOf(o.args.of(prepared)),
      initialArgs,
      argTypes: shown,
      globals: { ...o.globals, ...prepared.storyGlobals },
      onChange: (patch) => {
        o.args.update(prepared.id, patch);
      },
      onCode: (key, text) => {
        o.args.update(prepared.id, withCode({}, { [key]: text }, prepared.initialArgs, draw));
      },
      onReset: (keys) => {
        o.args.reset(prepared.id, keys);
      },
      idPrefix,
    };
    if (!keepWhileTyping(wrap.querySelector('table'), props))
      wrap.replaceChildren(renderControls(props));
  };
  draw();
  o.args.onChange(prepared.id, draw);
  return wrap;
}

export function storyControls(
  o: DocsPage,
  prepared: PreparedStory,
  given: TableSettings = {},
): HTMLElement {
  const settings = tableSettings(prepared.parameters, 'controls', given);
  const rows = rowsOf(prepared.argTypes, settings);
  const main = Object.values(rows).some((at) => at.table?.disable !== true)
    ? interactive(o, prepared, rows)
    : noInputs();
  return argTypesTabs(prepared, o.mod, settings, main, o.renderer.extractArgTypes);
}
