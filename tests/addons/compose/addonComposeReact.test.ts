/** @soroe/addon-compose in a React catalog (see composeScreen.ts). */
import { createElement, useState } from 'react';

import { screenCases } from '../../support/composeScreen';

screenCases('React', {
  renderer: () => import('../../../src/story/renderers/react'),
  h: createElement as never,
  useState,
});
