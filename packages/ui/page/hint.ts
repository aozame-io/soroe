/** Says once what the rulers can do. It goes when one of these was used, or closed. */
import type { Say } from './say';
import { rulerElement as el } from './scales';

const HINT_SEEN = 'soroe-measure-hint';

export type Hint = { el: HTMLElement; label: () => void; dismiss: () => void };

export function createHint(say: Say): Hint {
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
    hintClose.title = say('Close');
    hintClose.ariaLabel = hintClose.title;
    const key = navigator.userAgent.includes('Mac') ? '⌥ Option' : 'Alt';
    hintText.textContent = say(
      'Drag to measure. Hold {key} and move to another element for the gap. Click a ruler for a guide.',
      { key },
    );
  };
  return { el: hint, label, dismiss: dismissHint };
}
