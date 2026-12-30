/** Puts the preview on the canvas: its size, the zoom, a comparison beside it, a device around it. */
import { jsx, render } from '#preact';
import { toggleClass } from '#ui';
import { type DeviceAngle, type DeviceShape, deviceTilt } from '#ui/devices';
import { DeviceArt } from '#ui/jsx';

import { viewportGlobal } from '../../../shared/viewport/options';
import { RENDERING_GLOBAL, renderingOf } from '../../addons/devtools/shared';
import { comparing } from '../review/compareStatus';
import { globalOf, state, store } from '../state';
import { canvas, deviceArt, frameBox, frameWrap, iframe, turnBox } from '../ui';
import { fitScale, FRONT, isFront, viewportDevice } from './deviceFrame';
import type { Size } from './viewportSize';

import s from '../shell.module.css';

/** The width of a handle (viewportFrame.module.css). */
const HANDLE = 16;

/** The user's choice, kept for the next visit. */
let framed = store.get('deviceFrame') === true;
/** The drawn device, while there is one. */
let device: DeviceShape | undefined;
/** The scale at which the size is seen whole. A drag keeps it, so that the edge stays put. */
let fit = 1;
let isDragging = false;
/** Where the device is seen from; until the page is left. */
let angle = FRONT;
/** The preview's scale on screen: the zoom, or what makes it fit. */
let scale = 1;

/** The zoom as the toolbar shows it: the user's own, or the one that makes the size fit. */
export const shownZoom = (): number => state.zoom ?? fit;

const NO_INSETS: DeviceShape['insets'] = { top: 0, right: 0, bottom: 0, left: 0 };

/** The canvas's sides inside the padding; unlimited where nothing is laid out. */
function roomInCanvas(): Size {
  const style = getComputedStyle(canvas);
  const pad = (side: string): number =>
    Number.parseFloat(style.getPropertyValue(`padding-${side}`)) || 0;
  // Without the scroll bars: whether they show depends on the size that this decides
  const w = canvas.offsetWidth - pad('left') - pad('right');
  const h = canvas.offsetHeight - pad('top') - pad('bottom');
  return { w: w > 0 ? w : Number.POSITIVE_INFINITY, h: h > 0 ? h : Number.POSITIVE_INFINITY };
}

/** The scale to start from; `1` for a preview that fills the canvas, and where there is room. */
function fitOf(size: Size | undefined): number {
  if (size === undefined) return 1;
  const room = roomInCanvas();
  if (comparing() === 'side') return Math.min(1, room.w / (size.w * 2));
  // The handles stand outside the device; those of a bare screen lie in the padding
  return device === undefined
    ? fitScale({ width: size.w, height: size.h }, room)
    : fitScale(device, { w: room.w - 2 * HANDLE, h: room.h - HANDLE });
}

/** Finds the device for the size, and the scale at which it is seen whole. */
function placeDevice(size: Size | undefined, picked: string | undefined): void {
  const { value = '' } = viewportGlobal({ viewport: globalOf('viewport').value });
  device =
    framed && size !== undefined && comparing() !== 'side'
      ? viewportDevice(value, picked, size, state.parameters)
      : undefined;
  if (!isDragging) fit = fitOf(size);
}

const px = (n: number): string => `${n * scale}px`;

function layOutDevice(): void {
  const { top, right, bottom, left } = device?.insets ?? NO_INSETS;
  toggleClass(frameBox, s['is-framed'], device !== undefined);
  frameBox.style.margin = device === undefined ? '' : [top, right, bottom, left].map(px).join(' ');
  frameBox.style.setProperty('--device-right', px(right));
  frameBox.style.setProperty('--device-bottom', px(bottom));
  frameBox.style.setProperty('--device-top', px(top));
  frameBox.style.setProperty('--device-left', px(left));
  turnDevice();
  deviceArt.style.left = px(-left);
  deviceArt.style.top = px(-top);
  frameWrap.style.borderRadius = device === undefined ? '' : device.corners.map(px).join(' ');
}

/**
 * The browser's zoom to show the story under. Unlike the toolbar's zoom, a device keeps its size on
 * screen and its page gets narrower. Docs pages show the stories as they are.
 */
const browserZoom = (): number =>
  state.viewMode === 'docs' ? 1 : (renderingOf(globalOf(RENDERING_GLOBAL).value).browserZoom ?? 1);

export function sizeCanvas(size: Size | undefined, picked: string | undefined): void {
  const side = comparing() === 'side';
  const columns = side ? 2 : 1;
  placeDevice(size, picked);
  const zoom = shownZoom();
  scale = zoom;
  const page = browserZoom();
  let width: string;
  let height: string;
  toggleClass(canvas, s['is-fixed'], size !== undefined);
  if (size === undefined) {
    // Side by side, each frame keeps the width of the whole canvas and is drawn at half the size, so
    // that media queries see the same width as without the comparison
    scale = zoom / columns;
    width = `${100 / (zoom * page)}%`;
    height = `${100 / (scale * page)}%`;
    frameWrap.style.width = '';
    frameWrap.style.height = '';
  } else {
    width = `${size.w / page}px`;
    height = `${size.h / page}px`;
    frameWrap.style.width = `${size.w * scale * columns}px`;
    frameWrap.style.height = `${size.h * scale}px`;
  }
  toggleClass(frameWrap, s['is-side'], side);
  frameWrap.querySelectorAll('iframe').forEach((frame) => {
    frame.style.width = width;
    frame.style.height = height;
    frame.style.transform = scale * page === 1 ? '' : `scale(${scale * page})`;
  });
  layOutDevice();
}

/** The story's own background, for the strip above a phone's screen. */
function storyBackground(): string {
  try {
    const body = iframe.contentDocument?.body;
    const color = body ? getComputedStyle(body).backgroundColor : '';
    if (color !== '' && color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)') return color;
  } catch {
    // Another catalog's page on another origin
  }
  return 'var(--soroe-preview-bg)';
}

/** Draws the device; also when the story has rendered, for its background. */
export function drawDevice(): void {
  const background = device === undefined ? '' : storyBackground();
  // Else the frame's own color shows as a line around the round corners
  iframe.style.background = background;
  render(
    device === undefined
      ? null
      : jsx(DeviceArt, { shape: device, scale, background, tilted: !isFront(angle) }),
    deviceArt,
  );
}

/** Turns the device around its own middle. */
function turnDevice(): void {
  toggleClass(turnBox, s['is-tilted'], device !== undefined);
  if (device === undefined) {
    turnBox.style.transform = '';
    return;
  }
  const { insets, width: w, height: h } = device;
  const middle = [px(w / 2 - insets.left), px(h / 2 - insets.top)];
  turnBox.style.transformOrigin = middle.join(' ');
  // Upright there is no transform at all: it would blur the text a little
  turnBox.style.transform = isFront(angle) ? '' : deviceTilt(device, angle, scale);
}

/** The angle of the device on the canvas, if there is one. */
export const deviceAngle = (): DeviceAngle | undefined =>
  device === undefined ? undefined : angle;

export function setAngle(next: DeviceAngle): void {
  angle = next;
  turnDevice();
}

export const isFramed = (): boolean => framed;

export function setFramed(on: boolean): void {
  framed = on;
  store.set('deviceFrame', on);
}

/** While an edge is dragged. */
export function setDragging(on: boolean): void {
  isDragging = on;
  // The canvas would swallow the pointer
  frameWrap.style.pointerEvents = on ? 'none' : '';
}

/** Calls back when the canvas gets another size, for what is fitted into it. */
export function watchCanvas(onResize: () => void): void {
  new ResizeObserver(() => {
    if (!isDragging) onResize();
  }).observe(canvas);
}

/** The size at which the dragged edge is under the pointer. The preview is centered while it fits. */
export function sizeAt(x: number, y: number, top: number): Size {
  const area = canvas.getBoundingClientRect();
  const style = getComputedStyle(canvas);
  const start = Number.parseFloat(style.paddingLeft) || 0;
  const room = canvas.clientWidth - start - (Number.parseFloat(style.paddingRight) || 0);
  const { left, right } = device?.insets ?? NO_INSETS;
  const [before, after] = [left * scale, right * scale];
  const fromStart = x - area.left - start;
  // Centered, the edge moves by half of what is added, and a device can be wider on one side
  const centered = 2 * fromStart - room - before + after;
  const fits = centered + before + after <= room;
  return {
    w: (fits ? centered : fromStart - before + canvas.scrollLeft) / scale,
    h: (y - area.top + canvas.scrollTop - top) / scale,
  };
}
