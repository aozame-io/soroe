/**
 * What a VRM says of itself: whom it shows, who made it and what it may be used for. VRM is glTF with this
 * beside it, so it is read from the JSON, also where nothing is there that brings the person to life.
 */
import { isObject, type Gltf } from './gltf';

/** What someone may do with an avatar, as its file says. What the file leaves open is not here. */
export type ModelTerms = {
  /** Who may appear as this person. */
  use?: 'author' | 'licensed' | 'everyone';
  /** For money: nobody, single persons only, or companies too. */
  commercial?: 'no' | 'personal' | 'yes';
  /** Changing it: not at all, for oneself, or also to pass on. */
  changes?: 'no' | 'own' | 'yes';
  redistribution?: boolean;
  /** Whether its author has to be named. */
  credit?: boolean;
  violent?: boolean;
  sexual?: boolean;
  political?: boolean;
  antisocial?: boolean;
  /** The name of a license, or the address of one. */
  license?: string;
};

/** The person in a VRM. */
export type ModelAvatar = {
  /** Which VRM it is: `0.x` or `1.0`. */
  version: '0.x' | '1.0';
  name: string;
  authors: readonly string[];
  terms: ModelTerms;
};

type Json = Readonly<Record<string, unknown>>;
export const jsonOf = (value: unknown): Json =>
  isObject(value) && !Array.isArray(value) ? { ...value } : {};

/** A line of text, cut where nobody reads on: the file may hold a book. */
const textOf = (value: unknown): string =>
  typeof value === 'string' ? value.trim().slice(0, 200) : '';

/** One of a few words that a file may say, in ours. */
function saidIn<T>(words: Readonly<Record<string, T>>, value: unknown): T | undefined {
  return typeof value === 'string' && Object.hasOwn(words, value) ? words[value] : undefined;
}

/** Without what is not known, so that nothing is told of it. */
function known(terms: { [Key in keyof ModelTerms]: ModelTerms[Key] | undefined }): ModelTerms {
  return Object.fromEntries(
    Object.entries(terms).filter(([, value]) => value !== undefined && value !== ''),
  );
}

/** VRM 1.0 says what holds where the file is silent: always the least. */
function newer(meta: Json): ModelAvatar {
  const { authors } = meta;
  const is = (name: string): boolean => meta[name] === true;
  return {
    version: '1.0',
    name: textOf(meta['name']),
    authors: (Array.isArray(authors) ? authors : []).slice(0, 20).map(textOf).filter(Boolean),
    terms: known({
      use:
        saidIn(
          { onlySeparatelyLicensedPerson: 'licensed', everyone: 'everyone' } as const,
          meta['avatarPermission'],
        ) ?? 'author',
      commercial:
        saidIn(
          { personalProfit: 'personal', corporation: 'yes' } as const,
          meta['commercialUsage'],
        ) ?? 'no',
      changes:
        saidIn(
          { allowModification: 'own', allowModificationRedistribution: 'yes' } as const,
          meta['modification'],
        ) ?? 'no',
      redistribution: is('allowRedistribution'),
      credit: meta['creditNotation'] !== 'unnecessary',
      violent: is('allowExcessivelyViolentUsage'),
      sexual: is('allowExcessivelySexualUsage'),
      political: is('allowPoliticalOrReligiousUsage'),
      antisocial: is('allowAntisocialOrHateUsage'),
      license: textOf(meta['otherLicenseUrl']) || textOf(meta['licenseUrl']),
    }),
  };
}

const ALLOWED = { Allow: true, Disallow: false } as const;

/** VRM 0.x, whose names are written as they are in the files, with their mistakes. */
function older(meta: Json): ModelAvatar {
  const license = textOf(meta['licenseName']);
  return {
    version: '0.x',
    name: textOf(meta['title']),
    authors: [textOf(meta['author'])].filter(Boolean),
    terms: known({
      use: saidIn(
        {
          OnlyAuthor: 'author',
          ExplicitlyLicensedPerson: 'licensed',
          Everyone: 'everyone',
        } as const,
        meta['allowedUserName'],
      ),
      commercial: saidIn({ Allow: 'yes', Disallow: 'no' } as const, meta['commercialUssageName']),
      changes: undefined,
      redistribution: license === 'Redistribution_Prohibited' ? false : undefined,
      credit: undefined,
      violent: saidIn(ALLOWED, meta['violentUssageName']),
      sexual: saidIn(ALLOWED, meta['sexualUssageName']),
      political: undefined,
      antisocial: undefined,
      license:
        textOf(meta['otherLicenseUrl']) ||
        (license.startsWith('CC') ? license.replaceAll('_', ' ') : ''),
    }),
  };
}

/** The person in a glTF, or nothing where it is of something else. */
export function avatarOf(gltf: Gltf): ModelAvatar | undefined {
  const { VRMC_vrm: now, VRM: before } = jsonOf(gltf.extensions);
  if (isObject(now)) return newer(jsonOf(jsonOf(now)['meta']));
  return isObject(before) ? older(jsonOf(jsonOf(before)['meta'])) : undefined;
}
