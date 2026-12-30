/** The live page or story beside the results of the search, in a preview of its own. */
import { listenToPreview, send } from '../../../shared/channel/channel';
import { previewRequest } from '../canvas/previewRequest';
import { previewSrc } from '../urlParams';
import type { SearchRow } from './searchRows';

/** Someone who holds an arrow key down passes many rows: only the one they stay on is drawn. */
const STAY_MS = 120;

export type PreviewFrame = { show: (row: SearchRow | undefined) => void; stop: () => void };

export function previewFrame(box: HTMLElement): PreviewFrame {
  const frame = document.createElement('iframe');
  // Only to look at: the keys belong to the search
  frame.inert = true;
  frame.tabIndex = -1;
  frame.src = previewSrc(location.search);
  let isReady = false;
  let wanted: SearchRow | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const ask = (): void => {
    if (!isReady || wanted === undefined || frame.contentWindow === null) return;
    const msg = previewRequest(wanted.entry.id, wanted.reveal);
    if (msg !== undefined) send(frame.contentWindow, msg);
  };
  const deafen = listenToPreview((msg, { source }) => {
    if (msg.type !== 'previewReady' || source !== frame.contentWindow) return;
    isReady = true;
    ask();
  });
  box.append(frame);
  return {
    show(row) {
      wanted = row;
      frame.hidden = row === undefined;
      clearTimeout(timer);
      timer = setTimeout(ask, STAY_MS);
    },
    stop() {
      clearTimeout(timer);
      deafen();
      frame.remove();
    },
  };
}
