/** Pseudo-states addon (manager): a toolbar menu that forces :hover, :focus, … on the whole story. */
import { t } from '../../client/i18n';
import { isRecord } from '../../guards';
import { addons, toolMenu, types, useGlobals } from '../../manager';
import { createStayOpen } from '../stayOpen';
import { PSEUDO_STATES } from './rewrite';
import { LABELS, PSEUDO_GLOBAL, PSEUDO_KEYS } from './shared';

const ADDON_ID = 'storybook/pseudo-states';

function PseudoStatesTool(stayOpen: (menu: HTMLElement) => void): HTMLElement {
  const [globals, updateGlobals, storyGlobals] = useGlobals();
  const current = isRecord(globals[PSEUDO_GLOBAL]) ? globals[PSEUDO_GLOBAL] : {};
  const disabled = Object.hasOwn(storyGlobals, PSEUDO_GLOBAL);
  const menu = toolMenu({
    icon: 'pointer',
    label: t('Pseudo states'),
    disabled,
    items: PSEUDO_STATES.map((s) => ({
      id: PSEUDO_KEYS[s],
      title: `${LABELS[s]} (:${s})`,
      checked: current[PSEUDO_KEYS[s]] === true,
    })),
    onToggle: (id, checked) => {
      const next = Object.fromEntries(
        Object.entries({ ...current, [id]: checked }).filter(([, v]) => v === true),
      );
      updateGlobals({ [PSEUDO_GLOBAL]: Object.keys(next).length === 0 ? undefined : next });
    },
  });
  if (!disabled) stayOpen(menu);
  return menu;
}

addons.register(ADDON_ID, () => {
  const stayOpen = createStayOpen();
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOL,
    title: 'CSS pseudo states',
    match: ({ viewMode }) => viewMode === 'story',
    render: () => PseudoStatesTool(stayOpen),
  });
});
