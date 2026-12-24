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
