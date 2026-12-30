import type { Tone } from '#ui';

import type { PlayStatus, PlayStep } from '../../../shared/channel/channel';

/** The color of a play function's status: in the list of interactions, and on the panel's tab. */
export const PLAY_TONES: Record<PlayStatus | PlayStep['status'] | 'warning', Tone> = {
  running: 'warning',
  paused: 'warning',
  passed: 'success',
  failed: 'danger',
  pending: 'neutral',
  // what an addon's panel may answer
  warning: 'warning',
};
