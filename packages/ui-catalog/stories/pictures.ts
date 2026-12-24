/** Small drawings for the stories of pictures, made here: no file, no network, no one else's work. */
const picture = (width: number, height: number, body: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}">${body}</svg>`,
  )}`;

/** Green hills under a pale sun, 640 by 360. */
export const HILLS = picture(
  640,
  360,
  '<rect width="640" height="360" fill="#bcd7f5"/><circle cx="500" cy="96" r="44" fill="#fff3c4"/>' +
    '<path d="M0 250 Q150 120 320 230 T640 190 V360 H0Z" fill="#6fb38f"/>' +
    '<path d="M0 300 Q200 210 380 290 T640 270 V360 H0Z" fill="#3f8f6b"/>',
);

/** A cup of coffee seen from above, 400 by 400. */
export const CUP = picture(
  400,
  400,
  '<rect width="400" height="400" fill="#f1e4d3"/><circle cx="200" cy="200" r="130" fill="#fffaf2"/>' +
    '<circle cx="200" cy="200" r="100" fill="#6b4630"/><path d="M150 190 Q200 150 250 200 Q200 250 170 220Z" fill="#c9a27e"/>' +
    '<rect x="318" y="180" width="60" height="40" rx="20" fill="#fffaf2"/>',
);

/** A tall lighthouse at night, 300 by 500. */
export const LIGHTHOUSE = picture(
  300,
  500,
  '<rect width="300" height="500" fill="#1f2a44"/><circle cx="70" cy="80" r="3" fill="#fff"/><circle cx="230" cy="50" r="2" fill="#fff"/>' +
    '<path d="M150 150 L0 110 V190Z" fill="#ffe9a3" opacity=".5"/><path d="M125 170 H175 L190 430 H110Z" fill="#f4f4f4"/>' +
    '<rect x="120" y="130" width="60" height="40" fill="#ffd257"/><path d="M112 130 H188 L150 95Z" fill="#c8483b"/>' +
    '<path d="M119 260 H181 L184 310 H116Z" fill="#c8483b"/><rect y="430" width="300" height="70" fill="#31503f"/>',
);

/** Two sails on the sea at dusk, 640 by 360. */
export const SAILS = picture(
  640,
  360,
  '<rect width="640" height="360" fill="#f6c9a0"/><circle cx="320" cy="210" r="60" fill="#f08a5d"/>' +
    '<rect y="210" width="640" height="150" fill="#2f6f8f"/><path d="M180 230 V110 L260 230Z" fill="#fff"/>' +
    '<path d="M430 240 V150 L490 240Z" fill="#fdf1e3"/><path d="M150 232 H280 L262 250 H168Z M410 242 H505 L492 256 H422Z" fill="#3b2b2b"/>',
);

/** A row of houses in three colors, 640 by 360. */
export const HOUSES = picture(
  640,
  360,
  '<rect width="640" height="360" fill="#d9ecf7"/><rect y="300" width="640" height="60" fill="#8a8f98"/>' +
    '<path d="M60 300 V170 L140 110 L220 170 V300Z" fill="#e4736b"/><path d="M240 300 V150 L320 90 L400 150 V300Z" fill="#f2c14e"/>' +
    '<path d="M420 300 V180 L500 120 L580 180 V300Z" fill="#5b9aa0"/>' +
    '<path d="M120 300 V230 H160 V300Z M300 300 V230 H340 V300Z M480 300 V230 H520 V300Z" fill="#3b2b2b"/>',
);

/** A cactus in a pot, 400 by 400. */
export const CACTUS = picture(
  400,
  400,
  '<rect width="400" height="400" fill="#fbe8d3"/><rect x="170" y="90" width="60" height="190" rx="30" fill="#4f9d69"/>' +
    '<path d="M170 200 H130 V150" fill="none" stroke="#4f9d69" stroke-width="28" stroke-linecap="round"/>' +
    '<path d="M230 180 H270 V130" fill="none" stroke="#4f9d69" stroke-width="28" stroke-linecap="round"/>' +
    '<path d="M140 280 H260 L245 350 H155Z" fill="#c8693b"/>',
);

/** An address that gives no picture, without asking the network. */
export const MISSING = 'data:image/png;base64,AAAA';
/** A file in a format no browser shows. */
export const UNKNOWN_FORMAT = 'data:image/x-soroe-sample;base64,AAAA';

/** A person in front of a wall, drawn, 480 by 600: taller than the frame of an avatar. */
export const PORTRAIT = picture(
  480,
  600,
  '<rect width="480" height="600" fill="#d9e6f2"/><rect y="430" width="480" height="170" fill="#b7c9da"/>' +
    '<path d="M90 600 Q90 400 240 400 T390 600Z" fill="#3b6ea5"/><rect x="205" y="330" width="70" height="90" rx="30" fill="#e9b999"/>' +
    '<circle cx="240" cy="250" r="105" fill="#f2c9a7"/><path d="M135 240 Q140 120 240 125 T345 240 Q300 180 240 185 T135 240Z" fill="#4a3426"/>' +
    '<circle cx="200" cy="255" r="10" fill="#33261d"/><circle cx="280" cy="255" r="10" fill="#33261d"/>' +
    '<path d="M205 300 Q240 328 275 300" fill="none" stroke="#b5654a" stroke-width="7" stroke-linecap="round"/>',
);

/** A face with short hair, 200 by 200. */
export const FACE = picture(
  200,
  200,
  '<rect width="200" height="200" fill="#f3c9a5"/><path d="M20 200 Q100 120 180 200Z" fill="#27445c"/>' +
    '<rect x="84" y="120" width="32" height="40" fill="#e0a57c"/><circle cx="100" cy="90" r="44" fill="#eeb88f"/>' +
    '<path d="M54 92 Q50 38 100 38 T146 92 Q134 66 104 68 T54 92Z" fill="#3a2a25"/>',
);

/** Green lights in the sky above dark hills, 640 by 280. */
export const NIGHT = picture(
  640,
  280,
  '<defs><linearGradient id="a" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#5ff2b5" stop-opacity=".85"/><stop offset="1" stop-color="#7a5cff" stop-opacity="0"/></linearGradient></defs>' +
    '<rect width="640" height="280" fill="#0e1536"/><g fill="#fff"><circle cx="60" cy="40" r="2"/><circle cx="210" cy="70" r="1.5"/><circle cx="420" cy="30" r="2"/><circle cx="560" cy="80" r="1.5"/></g>' +
    '<path d="M0 190 Q120 110 250 170 T480 130 T640 160 V20 Q520 0 400 40 T180 20 T0 60Z" fill="url(#a)"/>' +
    '<path d="M0 230 L110 170 L210 226 L330 156 L450 232 L560 184 L640 220 V280 H0Z" fill="#070b1d"/>',
);
