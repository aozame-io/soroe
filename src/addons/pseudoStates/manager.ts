import { register } from '../../client/manager/registry';
import { toolMenu } from '../../client/manager/widgets';
/** Pseudo-states addon (manager): a toolbar menu that forces :hover, :focus, … on the whole story. */
import { isRecord } from '../../guards';
import { PSEUDO_STATES } from './rewrite';
import { LABELS, PSEUDO_GLOBAL } from './shared';

register('pseudo-states', (api) => {
  api.addTool({
    id: 'pseudo-states',
    order: 47,
    match: (ctx) => ctx.viewMode !== 'docs',
    render: (ctx) => {
      const current = isRecord(ctx.globals[PSEUDO_GLOBAL]) ? ctx.globals[PSEUDO_GLOBAL] : {};
      return toolMenu({
        icon: 'pointer',
        label: 'Pseudo states',
        disabled: Object.hasOwn(ctx.storyGlobals, PSEUDO_GLOBAL),
        items: PSEUDO_STATES.map((s) => ({
          id: s,
          title: `${LABELS[s]} (:${s})`,
          checked: current[s] === true,
        })),
        onToggle: (id, checked) => {
          const next = Object.fromEntries(
            Object.entries({ ...current, [id]: checked }).filter(([, v]) => v === true),
          );
          api.setGlobals({ [PSEUDO_GLOBAL]: Object.keys(next).length === 0 ? undefined : next });
        },
      });
    },
  });
});
