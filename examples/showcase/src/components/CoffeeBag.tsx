import { useId, type ReactNode } from 'react';

import type { Coffee } from '../lib/shop';

export type CoffeeBagProps = {
  /** Which picture is printed on the bag */
  art: Coffee['id'];
  /** Color behind the bag */
  color: string;
};

const BAG =
  'M98 50H222C219 96 227 184 233 254Q234 268 220 268H100Q86 268 87 254C93 184 101 96 98 50Z';

const rays = Array.from({ length: 16 }, (_, i) => i * 22.5);
const waves = [128, 156, 184, 212, 240];
const stars = [
  [112, 78, 3],
  [138, 98, 2],
  [208, 156, 3],
  [116, 142, 2.4],
  [196, 76, 2],
] as const;
const flowers = [
  { x: 124, y: 104, size: 1.15, petals: '#e8467c', heart: '#ffd35c' },
  { x: 194, y: 138, size: 1.4, petals: '#ffffff', heart: '#f29a1f' },
  { x: 128, y: 186, size: 1.3, petals: '#f7a823', heart: '#a3324f' },
  { x: 206, y: 222, size: 1.1, petals: '#e8467c', heart: '#ffd35c' },
];

/** What is behind the bag, and what is printed on it */
const SCENES: Record<Coffee['id'], { backdrop: ReactNode; print: ReactNode }> = {
  sunrise: {
    backdrop: rays.map((angle) => (
      <path
        key={angle}
        d="M160 170L-60 -10V60Z"
        fill="#fff"
        opacity="0.22"
        transform={`rotate(${String(angle)} 160 170)`}
      />
    )),
    print: (
      <>
        <path d="M80 40h160v230H80z" fill="#ef5a3c" />
        <circle cx="160" cy="196" r="92" fill="#f98a4b" />
        <circle cx="160" cy="196" r="70" fill="#fdb95a" />
        <circle cx="160" cy="196" r="48" fill="#ffe3a1" />
        <path d="M80 196h160v80H80z" fill="#8f2346" />
        <path d="M80 214h160M80 232h160M80 250h160" stroke="#ef5a3c" strokeWidth="5" />
      </>
    ),
  },
  harbor: {
    backdrop: [70, 130, 190, 250].map((y) => (
      <path
        key={y}
        d={`M-40 ${String(y)}q30 -26 60 0t60 0t60 0t60 0t60 0t60 0t60 0`}
        fill="none"
        stroke="#fff"
        strokeWidth="12"
        opacity="0.2"
      />
    )),
    print: (
      <>
        <path d="M80 40h160v230H80z" fill="#fbf1dc" />
        <path d="M156 72v56h-40zM164 84v44h32z" fill="#e4472f" />
        <path d="M112 134h96l-14 22h-68z" fill="#12305c" />
        {waves.slice(1).map((y, i) => (
          <path
            key={y}
            d={`M64 ${String(y)}q16 -20 32 0t32 0t32 0t32 0t32 0t32 0V290H64z`}
            fill={['#7cc4e8', '#2f86c9', '#1b5a9e', '#12305c'][i]}
          />
        ))}
      </>
    ),
  },
  midnight: {
    backdrop: [150, 118, 86].map((r) => (
      <circle key={r} cx="160" cy="150" r={r} fill="#fff" opacity="0.12" />
    )),
    print: (
      <>
        <path d="M80 40h160v230H80z" fill="#1d1546" />
        <path d="M176 76a42 42 0 1 0 28 62a34 34 0 0 1-28-62z" fill="#ffd76a" />
        {stars.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="#fff" />
        ))}
        <path d="M70 226L122 168L160 210L196 176L250 232V280H70z" fill="#5b3fc0" />
        <path d="M70 250L110 214L150 246L206 206L250 246V280H70z" fill="#f2789f" />
      </>
    ),
  },
  meadow: {
    backdrop: (
      <>
        <path d="M-60 190Q60 90 200 180T400 150V320H-60z" fill="#fff" opacity="0.2" />
        <path d="M-60 240Q100 170 220 236T400 210V320H-60z" fill="#fff" opacity="0.2" />
      </>
    ),
    print: (
      <>
        <path d="M80 40h160v230H80z" fill="#1c5b46" />
        {flowers.map(({ x, y, size, petals, heart }) => (
          <g
            key={`${String(x)}-${String(y)}`}
            transform={`translate(${String(x)} ${String(y)}) scale(${String(size)})`}
          >
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <ellipse
                key={angle}
                cy="-15"
                rx="8.5"
                ry="13"
                fill={petals}
                transform={`rotate(${String(angle)})`}
              />
            ))}
            <circle r="8" fill={heart} />
          </g>
        ))}
        <path
          d="M168 84q16-20 30 0q-16 16-30 0zM150 238q16-20 30 0q-16 16-30 0zM92 146q12-16 24 0q-12 12-24 0z"
          fill="#7fc48a"
        />
      </>
    ),
  },
};

/** A bag of coffee in front of its color. Each coffee has a print of its own. */
export function CoffeeBag({ art, color }: CoffeeBagProps) {
  const id = useId();
  const { backdrop, print } = SCENES[art];
  return (
    <svg
      className="bag"
      viewBox="0 0 320 300"
      preserveAspectRatio="xMidYMid slice"
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`${id}front`}>
          <path d={BAG} />
        </clipPath>
        <linearGradient id={`${id}light`}>
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="0.12" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.32" />
        </linearGradient>
      </defs>
      {backdrop}
      <ellipse cx="160" cy="269" rx="92" ry="9" opacity="0.22" />
      <g className="bag__front">
        <g clipPath={`url(#${id}front)`}>
          {print}
          <path d="M80 40h160v230H80z" fill={`url(#${id}light)`} />
          <path d="M80 50h160v7H80z" opacity="0.2" />
        </g>
        {/* The folded top, held by a clip */}
        <path d="M97 30q0-4 4-4h118q4 0 4 4v22H97z" fill="#fffaf0" />
        <path d="M97 45h126v7H97z" opacity="0.12" />
        <path d="M90 34h140v8H90z" fill="#2b2440" />
      </g>
    </svg>
  );
}
