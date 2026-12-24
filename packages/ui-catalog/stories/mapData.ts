/** The numbers of the map stories: where the people who use a small service are, and what they pay for. */
export const USERS = [
  { country: 'US', users: 18_400, plan: 'pro' },
  { country: 'JP', users: 12_900, plan: 'pro' },
  { country: 'DE', users: 9600, plan: 'team' },
  { country: 'GB', users: 8200, plan: 'team' },
  { country: 'FR', users: 7400, plan: 'team' },
  { country: 'IN', users: 6900, plan: 'free' },
  { country: 'BR', users: 5200, plan: 'free' },
  { country: 'CA', users: 4800, plan: 'pro' },
  { country: 'AU', users: 3900, plan: 'pro' },
  { country: 'KR', users: 3600, plan: 'team' },
  { country: 'ES', users: 3100, plan: 'free' },
  { country: 'IT', users: 2900, plan: 'free' },
  { country: 'MX', users: 2400, plan: 'free' },
  { country: 'NL', users: 2200, plan: 'team' },
  { country: 'SE', users: 1800, plan: 'pro' },
  { country: 'PL', users: 1500, plan: 'free' },
  { country: 'ID', users: 1400, plan: 'free' },
  { country: 'SG', users: 1300, plan: 'pro' },
  { country: 'ZA', users: 900, plan: 'free' },
  { country: 'NZ', users: 700, plan: 'team' },
  { country: 'NG', users: 600, plan: 'free' },
  { country: 'AR', users: 500, plan: 'free' },
  { country: 'EG', users: 400, plan: 'free' },
  { country: 'MT', users: 120, plan: 'team' },
  { country: 'FJ', users: 60, plan: 'free' },
];

export const PLANS = [
  { key: 'free', label: 'Free' },
  { key: 'team', label: 'Team' },
  { key: 'pro', label: 'Pro' },
];

/** Where the offices are, each in a color said for it. */
export const OFFICES = [
  { country: 'JP', office: 'Tokyo', mark: 1 },
  { country: 'DE', office: 'Berlin', mark: 3 },
  { country: 'US', office: 'Austin', mark: 2 },
  { country: 'SG', office: 'Singapore', mark: 5 },
];

/** A rollout over Europe, by stage. */
export const EUROPE = [
  { country: 'FR', stage: 'live' },
  { country: 'DE', stage: 'live' },
  { country: 'NL', stage: 'live' },
  { country: 'BE', stage: 'live' },
  { country: 'ES', stage: 'trial' },
  { country: 'IT', stage: 'trial' },
  { country: 'PT', stage: 'trial' },
  { country: 'PL', stage: 'planned' },
  { country: 'SE', stage: 'planned' },
  { country: 'NO', stage: 'planned' },
  { country: 'LU', stage: 'live' },
  { country: 'MT', stage: 'trial' },
];

export const STAGES = [
  { key: 'live', label: 'Live' },
  { key: 'trial', label: 'Trial' },
  { key: 'planned', label: 'Planned' },
];

/** Every way to lay the globe flat: the sheets, then the round ones. */
export const PROJECTIONS = [
  'equal-earth',
  'mollweide',
  'winkel-tripel',
  'equirectangular',
  'mercator',
  'orthographic',
  'azimuthal-equidistant',
] as const;

/** The shops of a small chain in Japan, by prefecture. */
const SHOPS = [
  { prefecture: 'JP-01', shops: 31 },
  { prefecture: 'JP-02', shops: 8 },
  { prefecture: 'JP-03', shops: 7 },
  { prefecture: 'JP-04', shops: 14 },
  { prefecture: 'JP-05', shops: 6 },
  { prefecture: 'JP-06', shops: 7 },
  { prefecture: 'JP-07', shops: 11 },
  { prefecture: 'JP-08', shops: 16 },
  { prefecture: 'JP-09', shops: 12 },
  { prefecture: 'JP-10', shops: 13 },
  { prefecture: 'JP-11', shops: 38 },
  { prefecture: 'JP-12', shops: 34 },
  { prefecture: 'JP-13', shops: 96 },
  { prefecture: 'JP-14', shops: 57 },
  { prefecture: 'JP-15', shops: 13 },
  { prefecture: 'JP-16', shops: 8 },
  { prefecture: 'JP-17', shops: 9 },
  { prefecture: 'JP-18', shops: 6 },
  { prefecture: 'JP-19', shops: 6 },
  { prefecture: 'JP-20', shops: 14 },
  { prefecture: 'JP-21', shops: 13 },
  { prefecture: 'JP-22', shops: 22 },
  { prefecture: 'JP-23', shops: 46 },
  { prefecture: 'JP-24', shops: 11 },
  { prefecture: 'JP-25', shops: 9 },
  { prefecture: 'JP-26', shops: 19 },
  { prefecture: 'JP-27', shops: 62 },
  { prefecture: 'JP-28', shops: 35 },
  { prefecture: 'JP-29', shops: 8 },
  { prefecture: 'JP-30', shops: 6 },
  { prefecture: 'JP-31', shops: 4 },
  { prefecture: 'JP-32', shops: 5 },
  { prefecture: 'JP-33', shops: 12 },
  { prefecture: 'JP-34', shops: 17 },
  { prefecture: 'JP-35', shops: 8 },
  { prefecture: 'JP-36', shops: 5 },
  { prefecture: 'JP-37', shops: 7 },
  { prefecture: 'JP-38', shops: 9 },
  { prefecture: 'JP-39', shops: 5 },
  { prefecture: 'JP-40', shops: 33 },
  { prefecture: 'JP-41', shops: 5 },
  { prefecture: 'JP-42', shops: 8 },
  { prefecture: 'JP-43', shops: 11 },
  { prefecture: 'JP-44', shops: 8 },
  { prefecture: 'JP-45', shops: 7 },
  { prefecture: 'JP-46', shops: 10 },
  { prefecture: 'JP-47', shops: 12 },
];

/** Who looks after the shops around Osaka. */
const KINKI = [
  { prefecture: 'JP-24', team: 'east' },
  { prefecture: 'JP-25', team: 'east' },
  { prefecture: 'JP-26', team: 'east' },
  { prefecture: 'JP-27', team: 'west' },
  { prefecture: 'JP-28', team: 'west' },
  { prefecture: 'JP-29', team: 'south' },
  { prefecture: 'JP-30', team: 'south' },
];

const TEAMS = [
  { key: 'east', label: 'East' },
  { key: 'west', label: 'West' },
  { key: 'south', label: 'South' },
];

export const SHOPS_SHOWN = {
  label: 'Shops by prefecture',
  data: SHOPS,
  country: 'prefecture',
  value: 'shops',
  valueLabel: 'Shops',
};

export const KINKI_SHOWN = {
  label: 'Teams around Osaka',
  data: KINKI,
  country: 'prefecture',
  category: 'team',
  categories: TEAMS,
  categoryLabel: 'Team in charge',
};

/** The sea between Hokkaido and Urup. */
export const AROUND_HOKKAIDO = {
  label: 'Around Hokkaido',
  data: [{ country: 'JP', mark: 1 }],
  color: 'mark',
  legend: false,
  table: false,
  focus: { west: 139, south: 41, east: 151, north: 47 },
};

/** Several maps beside each other, each with a line of text below it. */
export const SIDE_BY_SIDE = {
  display: 'grid',
  gap: 'var(--soroe-space-l)',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
};

export const CAPTIONED = {
  display: 'grid',
  gap: 'var(--soroe-space-s)',
  gridTemplateColumns: 'minmax(0, 1fr)',
  overflowWrap: 'anywhere' as const,
};
