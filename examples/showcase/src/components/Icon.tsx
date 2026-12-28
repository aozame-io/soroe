const PATHS = {
  plus: 'M12 5v14M5 12h14',
  folder: 'M3.5 6.5h6l2 2.5h9v10h-17z',
  heart: 'M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7.3 4.2 4.2 0 0 1 20 9.2C20 15 12 20 12 20z',
  bin: 'M4.5 7h15M9.5 7V4h5v3M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5',
} as const;

export type IconProps = { name: keyof typeof PATHS };

/** The app's line icons, as tall as the text next to them. */
export function Icon({ name }: IconProps) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
