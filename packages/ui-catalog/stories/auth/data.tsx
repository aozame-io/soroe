/** @jsxImportSource #jsx */
/** What the stories of the sign-in screens show: made-up people and services. */
import { BuildingIcon, CircleIcon, SquareIcon } from '@soroe/icons';

import type { Account, Organization } from './accounts';
import type { Provider } from './form';

/** Services that do not exist, with drawings that are nobody's logo. An app passes its own. */
export const PROVIDERS: readonly Provider[] = [
  { id: 'circle', label: 'Continue with Circle ID', icon: <CircleIcon /> },
  { id: 'square', label: 'Continue with Square ID', icon: <SquareIcon /> },
  { id: 'sso', label: 'Sign in with your company', icon: <BuildingIcon /> },
];

export const ACCOUNTS: readonly Account[] = [
  { id: 'aoi', name: 'Aoi Tanaka', email: 'aoi@example.com', signedIn: true },
  { id: 'aoi-work', name: 'Aoi Tanaka', email: 'tanaka@example.org' },
  { id: 'ben', name: 'Ben Okafor', email: 'ben@example.com' },
];

export const ORGANIZATIONS: readonly Organization[] = [
  { id: 'app', name: 'Example App', role: 'Admin' },
  { id: 'shop', name: 'Coffee shop', role: 'Member' },
];

/** The stories only show the screens: what a press would do is the app's. */
export const nothing = (): undefined => undefined;
