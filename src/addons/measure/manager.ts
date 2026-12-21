/** Measure addon (manager): a toolbar toggle and the `M` shortcut for the `measureEnabled` global. */
import { register } from '../../client/manager/registry';
import { toolButton } from '../../client/manager/widgets';
import { MEASURE_GLOBAL } from './shared';

register('measure', (api) => {
  const toggle = (): void => {
    api.setGlobals({ [MEASURE_GLOBAL]: api.getContext().globals[MEASURE_GLOBAL] !== true });
  };
  api.addTool({
    id: 'measure',
    order: 45,
    match: (ctx) => ctx.viewMode !== 'docs',
    render: (ctx) =>
      toolButton('ruler', 'Measure on hover [M]', toggle, ctx.globals[MEASURE_GLOBAL] === true),
  });
  api.addShortcut({ key: 'm', description: 'Toggle measure', run: toggle });
});
