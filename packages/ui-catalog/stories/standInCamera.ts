/** A camera for the stories of `PhotoCamera` and `CodeScanner`: it films a drawing, and sees nothing of the reader. */
import type { CameraAsk, CodeDetector } from '@soroe/ui/preact';

import { range } from './range';

/** A real QR code that says `SOROE-2026`, so that a browser that reads codes reads this one too. */
const CODE = [
  '#######.....#.#######',
  '#.....#.#.#...#.....#',
  '#.###.#..#....#.###.#',
  '#.###.#..###..#.###.#',
  '#.###.#.#...#.#.###.#',
  '#.....#..##.#.#.....#',
  '#######.#.#.#.#######',
  '.........####........',
  '#.#.#.#....#....#..#.',
  '...#.#.###....##.###.',
  '####.##.#...#...#####',
  '#..##....#....##.###.',
  '.###..##.#..#.#.#...#',
  '........####.#.##.#..',
  '#######....#.####..##',
  '#.....#..#####.#.##..',
  '#.###.#.##.#.##.#..##',
  '#.###.#..#....#....#.',
  '#.###.#.##..#..#.#..#',
  '#.....#.......###.###',
  '#######.##..#.#.#.#.#',
];
export const TEXT = 'SOROE-2026';

const WIDTH = 640;
const HEIGHT = 480;

/** Hills under an evening sky. */
function landscape(context: CanvasRenderingContext2D): void {
  const sky = context.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#3b4a7a');
  sky.addColorStop(1, '#f3b58a');
  context.fillStyle = sky;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = '#fff3d6';
  context.beginPath();
  context.arc(440, 210, 42, 0, Math.PI * 2);
  context.fill();
  (
    [
      ['#6b6a94', 270, 150],
      ['#46507a', 330, 110],
      ['#26304f', 400, 80],
    ] as const
  ).forEach(([color, top, wave]) => {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(0, HEIGHT);
    range(0, WIDTH + 1, 8).forEach((x) => {
      context.lineTo(x, top + Math.sin(x / wave + top) * 34);
    });
    context.lineTo(WIDTH, HEIGHT);
    context.fill();
  });
}

/** A ticket on a table. */
function ticket(context: CanvasRenderingContext2D): void {
  context.fillStyle = '#8a6f5a';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = '#ffffff';
  context.fillRect(170, 90, 300, 300);
  context.fillStyle = '#1d1d1f';
  const cell = 11;
  const left = (WIDTH - CODE.length * cell) / 2;
  const top = (HEIGHT - CODE.length * cell) / 2;
  CODE.forEach((row, y) => {
    range(0, row.length).forEach((x) => {
      if (row[x] === '#') context.fillRect(left + x * cell, top + y * cell, cell, cell);
    });
  });
}

const films = (paint: (context: CanvasRenderingContext2D) => void) => (): Promise<MediaStream> => {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (context === null) return Promise.reject(new Error('This browser draws nothing'));
  paint(context);
  const stream = canvas.captureStream(10);
  // A canvas gives a picture only when it is drawn
  const timer = setInterval(() => {
    if (stream.getVideoTracks().every((track) => track.readyState === 'ended')) {
      clearInterval(timer);
    } else {
      paint(context);
    }
  }, 100);
  return Promise.resolve(stream);
};

export const landscapeCamera = films(landscape);
export const ticketCamera = films(ticket);

/** The person said no. */
export const refusedCamera = (_ask: CameraAsk): Promise<MediaStream> =>
  Promise.reject(new DOMException('No', 'NotAllowedError'));

/** Knows the one code of these stories, for browsers that read none. An app loads a real reader here. */
export const standInReader = (): CodeDetector => ({
  detect: () => Promise.resolve([{ rawValue: TEXT, format: 'qr_code' }]),
});
