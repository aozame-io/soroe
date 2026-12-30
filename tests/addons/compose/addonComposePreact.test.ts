/** @soroe/addon-compose in a Preact catalog (see composeScreen.ts). */
import { h } from 'preact';
import { useState } from 'preact/hooks';

import { screenCases } from '../../support/composeScreen';

screenCases('Preact', {
  renderer: () => import('../../../src/story/renderers/preact'),
  h: h as never,
  useState,
});
