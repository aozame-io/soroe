/** @soroe/addon-compose in a hono/jsx catalog (see composeScreen.ts). */
import { createElement, useState } from 'hono/jsx/dom';

import { screenCases } from '../../support/composeScreen';

screenCases('hono/jsx', {
  renderer: () => import('../../../src/story/renderers/hono'),
  h: createElement as never,
  useState,
});
