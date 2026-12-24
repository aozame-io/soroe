/** @jsxImportSource #jsx */
/** Two QR codes, made once with the `qrcode` package and read back with `jsqr`. An app makes its own. */
const MEMBER =
  'M0 0h7v1h-7zM9 0h2v1h-2zM12 0h1v1h-1zM14 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM12 1h1v1h-1zM14 1h1v1h-1zM20 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM9 2h1v1h-1zM12 2h1v1h-1zM14 2h1v1h-1zM16 2h3v1h-3zM20 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM9 3h1v1h-1zM12 3h1v1h-1zM14 3h1v1h-1zM16 3h3v1h-3zM20 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h5v1h-5zM14 4h1v1h-1zM16 4h3v1h-3zM20 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM10 5h2v1h-2zM14 5h1v1h-1zM20 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h7v1h-7zM9 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM16 8h1v1h-1zM19 8h1v1h-1zM0 9h2v1h-2zM3 9h2v1h-2zM7 9h2v1h-2zM10 9h2v1h-2zM14 9h1v1h-1zM17 9h1v1h-1zM20 9h1v1h-1zM0 10h1v1h-1zM3 10h4v1h-4zM10 10h2v1h-2zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h3v1h-3zM0 11h4v1h-4zM5 11h1v1h-1zM8 11h2v1h-2zM11 11h3v1h-3zM15 11h1v1h-1zM17 11h3v1h-3zM0 12h1v1h-1zM2 12h3v1h-3zM6 12h1v1h-1zM8 12h2v1h-2zM11 12h1v1h-1zM14 12h4v1h-4zM20 12h1v1h-1zM8 13h2v1h-2zM14 13h1v1h-1zM16 13h1v1h-1zM19 13h1v1h-1zM0 14h7v1h-7zM9 14h1v1h-1zM12 14h1v1h-1zM16 14h1v1h-1zM18 14h2v1h-2zM0 15h1v1h-1zM6 15h1v1h-1zM9 15h2v1h-2zM14 15h2v1h-2zM17 15h1v1h-1zM0 16h1v1h-1zM2 16h3v1h-3zM6 16h1v1h-1zM8 16h1v1h-1zM10 16h1v1h-1zM12 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM19 16h2v1h-2zM0 17h1v1h-1zM2 17h3v1h-3zM6 17h1v1h-1zM9 17h1v1h-1zM11 17h1v1h-1zM13 17h1v1h-1zM16 17h1v1h-1zM18 17h2v1h-2zM0 18h1v1h-1zM2 18h3v1h-3zM6 18h1v1h-1zM8 18h2v1h-2zM11 18h1v1h-1zM13 18h2v1h-2zM17 18h1v1h-1zM20 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM10 19h4v1h-4zM17 19h1v1h-1zM19 19h2v1h-2zM0 20h7v1h-7zM8 20h1v1h-1zM10 20h2v1h-2zM13 20h2v1h-2zM17 20h1v1h-1zM20 20h1v1h-1z';
const TICKET =
  'M0 0h7v1h-7zM8 0h1v1h-1zM10 0h1v1h-1zM14 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM11 1h2v1h-2zM14 1h1v1h-1zM20 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM9 2h2v1h-2zM12 2h1v1h-1zM14 2h1v1h-1zM16 2h3v1h-3zM20 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM10 3h1v1h-1zM14 3h1v1h-1zM16 3h3v1h-3zM20 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h5v1h-5zM14 4h1v1h-1zM16 4h3v1h-3zM20 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM12 5h1v1h-1zM14 5h1v1h-1zM20 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h7v1h-7zM8 7h3v1h-3zM0 8h1v1h-1zM4 8h1v1h-1zM6 8h5v1h-5zM12 8h6v1h-6zM20 8h1v1h-1zM0 9h2v1h-2zM5 9h1v1h-1zM7 9h4v1h-4zM12 9h2v1h-2zM17 9h1v1h-1zM19 9h2v1h-2zM1 10h2v1h-2zM6 10h2v1h-2zM9 10h2v1h-2zM12 10h1v1h-1zM15 10h4v1h-4zM1 11h1v1h-1zM3 11h3v1h-3zM7 11h1v1h-1zM9 11h4v1h-4zM20 11h1v1h-1zM1 12h1v1h-1zM3 12h1v1h-1zM5 12h2v1h-2zM8 12h1v1h-1zM11 12h1v1h-1zM13 12h2v1h-2zM19 12h2v1h-2zM8 13h5v1h-5zM19 13h2v1h-2zM0 14h7v1h-7zM8 14h2v1h-2zM11 14h1v1h-1zM14 14h1v1h-1zM17 14h4v1h-4zM0 15h1v1h-1zM6 15h1v1h-1zM13 15h2v1h-2zM16 15h1v1h-1zM19 15h1v1h-1zM0 16h1v1h-1zM2 16h3v1h-3zM6 16h1v1h-1zM8 16h3v1h-3zM12 16h3v1h-3zM18 16h1v1h-1zM20 16h1v1h-1zM0 17h1v1h-1zM2 17h3v1h-3zM6 17h1v1h-1zM10 17h1v1h-1zM12 17h6v1h-6zM19 17h2v1h-2zM0 18h1v1h-1zM2 18h3v1h-3zM6 18h1v1h-1zM9 18h2v1h-2zM12 18h2v1h-2zM15 18h1v1h-1zM18 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM10 19h3v1h-3zM15 19h1v1h-1zM17 19h2v1h-2zM20 19h1v1h-1zM0 20h7v1h-7zM8 20h2v1h-2zM11 20h1v1h-1zM14 20h1v1h-1zM18 20h3v1h-3z';

function Code({ label, path }: { label: string; path: string }) {
  return (
    <svg width="124" height="124" viewBox="-2 -2 25 25" role="img" aria-label={label}>
      <path d={path} fill="currentColor" shapeRendering="crispEdges" />
    </svg>
  );
}

/** Says `M-2048-1177`. */
export function MemberCode() {
  return <Code label="QR code: M-2048-1177" path={MEMBER} />;
}
/** Says `NL-0731-A12`. */
export function TicketCode() {
  return <Code label="QR code: NL-0731-A12" path={TICKET} />;
}
