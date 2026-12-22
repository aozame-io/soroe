/** Says once what the rulers can do. It goes when one of these was used, or closed. */
import { t } from '../../client/i18n';
import { rulerElement as el } from './scales';

const HINT_SEEN = 'soroe-measure-hint';

export type Hint = { el: HTMLElement; label: () => void; dismiss: () => void };

export function createHint(): Hint {
  const hintText = document.createElement('span');
  const hintClose = el('button', '', document.createTextNode('×'));
  hintClose.type = 'button';
  const hint = el('div', 'hint', hintText, hintClose);
  const dismissHint = (): void => {
    if (hint.hidden !== false) return;
    hint.hidden = true;
    try {
      localStorage.setItem(HINT_SEEN, '1');
    } catch {
      // storage is off: it is shown again next time
    }
  };
  try {
    hint.hidden = localStorage.getItem(HINT_SEEN) !== null;
  } catch {
    hint.hidden = false;
  }
  hintClose.addEventListener('click', dismissHint);

  const label = (): void => {
    hintClose.title = t('Close');
    hintClose.ariaLabel = hintClose.title;
    const key = navigator.userAgent.includes('Mac') ? '⌥ Option' : 'Alt';
    hintText.textContent = t(
      'Drag to measure. Hold {key} and move to another element for the gap. Click a ruler for a guide.',
      { key },
    );
  };
  return { el: hint, label, dismiss: dismissHint };
}
