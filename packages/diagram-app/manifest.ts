/** The web app manifest: what the browser tells the computer about the app when it is installed. */
import { DRAWIO } from './src/format';
import { wordsIn } from './src/words';

export const ICONS = [
  { size: 192, purpose: 'any' },
  { size: 512, purpose: 'any' },
  { size: 512, purpose: 'maskable' },
] as const;

export const manifest = {
  name: wordsIn('en').app,
  short_name: 'Diagram',
  description: 'Draws diagrams, and opens and saves .drawio files',
  start_url: './',
  scope: './',
  display: 'standalone',
  background_color: '#ffffff',
  theme_color: '#5b5bd6',
  icons: ICONS.map(({ size, purpose }) => ({
    src: `./icon-${String(size)}.png`,
    sizes: `${String(size)}x${String(size)}`,
    type: 'image/png',
    purpose,
  })),
  // Only what is a drawing for certain: an app that takes every .svg or .xml would be in the way
  // Each file in a window of its own, also when several are opened at once
  file_handlers: [
    { action: './', accept: { [DRAWIO]: ['.drawio'] }, launch_type: 'multiple-clients' },
  ],
  launch_handler: { client_mode: 'navigate-new' },
};
