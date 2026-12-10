/**
 * Camos / gun skins (owner: economy feature). A camo is a texture recipe run through the client's
 * developer and applied to the weapon's camo-able materials (viewmodel and third-person gun).
 * The client registers each as texture `camo.<id>` (src/client/features/economy/camos.ts) and
 * exports `camoPreview(id)` for pickers. Per-weapon selection lives in `WeaponLoadout.camo`.
 *
 * Two collections:
 * - the global camos (no `collection`): bought once with CoD Points, usable on every weapon
 *   (simplified from BO1's per-weapon purchase);
 * - the MW2 collection (`collection: 'mw2'`, ids `mw2_*`): Modern Warfare 2's eight camos, never
 *   sold. Each one unlocks per weapon through MW2's own challenge (`weaponChallenge`: headshots
 *   with that gun, the Expert I-VI ladder; Desert and Arctic are open from the start) and only fits
 *   primary weapons, as in MW2. Rules: `src/shared/defs/camo-unlocks.ts`.
 * - the Mastery collection (`collection: 'mastery'`, ids `mastery_*`): our own hard per-gun ladder
 *   (`MASTERY_CAMOS` below), never sold, on every classable primary and secondary. Four of them
 *   animate on the gun (`recipe.fx`).
 */
import { indexById } from './registry';

/** Pattern ids the client's camo painter knows. */
export type CamoPattern =
  | 'blotch'
  | 'tiger'
  | 'digital'
  | 'urban'
  | 'snow'
  | 'blossom'
  | 'flora'
  | 'metal'
  | 'ice'
  | 'dragon'
  // MW2 collection
  | 'erdl'
  | 'splinter'
  | 'marpat'
  | 'tigerstripe'
  | 'fall'
  // Mastery collection
  | 'oxide'
  | 'static'
  | 'ember'
  | 'nightglass'
  | 'aurora'
  | 'prism';

/**
 * Cheap on-gun animation for a camo (client look shader, `USE_FX`): no texture repaint, just a few
 * shared uniforms per camo updated from the clock. Static camos leave it out.
 */
export interface CamoFx {
  /** UV scroll in texture tiles per second, [u, v]; stepped in whole texels (pixel-art motion). */
  scroll?: [number, number];
  /** Self-glow on the bright texels (luma above `key`): base strength (0..~1.5). */
  glow?: number;
  /** Glow pulse: amplitude added to `glow` at the top of a slow sine, and its rate (Hz). */
  pulse?: number;
  pulseHz?: number;
  /** Luma range [from, to] that glows (smoothstep). Default [0.45, 0.8]. */
  key?: [number, number];
  /** Hue rotation rate (turns per second; 0 = none), stepped to 24 steps per turn. */
  hueHz?: number;
}

/** Recipe for the texture developer: a source photo id, a CSS filter, and an optional pattern. */
export interface CamoRecipe {
  /** Photo id from assets/textures (without extension). */
  photo?: string;
  /** CSS canvas filter, e.g. 'hue-rotate(-140deg) saturate(.45)'. */
  filter?: string;
  /** Pattern overlay id the client knows (blotches, tiger, digital...). */
  pattern?: CamoPattern | (string & {});
  /** Palette (0xRRGGBB): base colour first, then pattern layers. */
  colors?: number[];
  /** Pattern scale (1 = default). */
  scale?: number;
  /** On-gun animation (Mastery camos). Absent = a static camo. */
  fx?: CamoFx;
}

/** Which collection a camo belongs to: MW2's per-weapon set, or the Mastery ladder (none = the global CoD Points camos). */
export type CamoCollection = 'mw2' | 'mastery';

/** Per-weapon career stats a camo challenge can count (`stats['weapon.<id>.<stat>']`, kept by the progression tracker). */
export const WEAPON_CAMO_STATS = ['kills', 'headshots', 'doubles', 'fives'] as const;
export type WeaponCamoStat = (typeof WEAPON_CAMO_STATS)[number];

/**
 * A per-weapon challenge (MW2 and Mastery collections). Every requirement given must be met:
 * - a count of a per-weapon career stat with that gun (`kills`, `headshots`, `doubles`: the 2nd
 *   kill of a multi-kill chain where both kills were with this gun, `fives`: a life's 5th kill made
 *   with this gun);
 * - `camos`: these other camos all unlocked on that same gun;
 * - `gunsWith`: account-wide, `camo` unlocked on at least `guns` different guns (then the camo is
 *   open on every gun it fits).
 * An empty challenge means open from the start.
 */
export interface WeaponCamoChallenge {
  kills?: number;
  headshots?: number;
  doubles?: number;
  fives?: number;
  camos?: string[];
  gunsWith?: { camo: string; guns: number };
  /** The challenge name ("Expert I", "Mastery II"), shown next to the progress. */
  title?: string;
}

export interface CamoDef {
  id: string;
  name: string;
  /** Set for the MW2 and Mastery collections (shown under their own headings; unlocked per weapon, never sold). */
  collection?: CamoCollection;
  /** MW2 / Mastery collections: what unlocks it on a weapon. */
  weaponChallenge?: WeaponCamoChallenge;
  /** CoD Points price (buy), or an unlock rule. */
  price?: number;
  unlock?: { level?: number; prestige?: number; challenge?: string };
  /** Shown in pickers: 'standard', or 'special' for the prestige/gold tier. */
  tier?: 'standard' | 'special';
  /** null = the weapon's own finish. */
  recipe: CamoRecipe | null;
}

const LINEN = 'rough_linen';
const JERSEY = 'cotton_jersey';
const METAL = 'blue_metal_plate';

export const CAMOS: CamoDef[] = [
  { id: 'none', name: 'None', price: 0, recipe: null },
  { id: 'woodland', name: 'Woodland', price: 500, unlock: { level: 2 }, recipe: { photo: LINEN, filter: 'hue-rotate(-150deg) saturate(.5) brightness(.8)', pattern: 'blotch', colors: [0x56653a, 0x2f3b22, 0x6e5a3a, 0x1e1c16] } },
  { id: 'dusty', name: 'Dusty', price: 500, unlock: { level: 4 }, recipe: { photo: LINEN, filter: 'sepia(.6) saturate(.6) brightness(1.05)', pattern: 'blotch', colors: [0xb3a184, 0x8f7c5f, 0xcdbd9d, 0x6d5f49], scale: 1.3 } },
  { id: 'desert', name: 'Desert', price: 500, unlock: { level: 6 }, recipe: { photo: JERSEY, filter: 'sepia(.8) saturate(.9) brightness(1.1)', pattern: 'blotch', colors: [0xc8aa78, 0xa47e4f, 0xe0cba0, 0x7b5d3b], scale: 0.8 } },
  { id: 'digital', name: 'Digital', price: 750, unlock: { level: 9 }, recipe: { photo: JERSEY, filter: 'grayscale(.6) brightness(.9)', pattern: 'digital', colors: [0x6c7468, 0x434a42, 0x8f978a, 0x2a2e29] } },
  { id: 'tiger', name: 'Tiger', price: 1000, unlock: { level: 12 }, recipe: { photo: LINEN, filter: 'hue-rotate(-150deg) saturate(.4) brightness(.8)', pattern: 'tiger', colors: [0x5f6a40, 0x1c1f14, 0x7d7650] } },
  { id: 'berlin', name: 'Berlin', price: 1000, unlock: { level: 15 }, recipe: { photo: JERSEY, filter: 'grayscale(1) brightness(.85)', pattern: 'urban', colors: [0x707070, 0x4a4a4a, 0x9a9a9a, 0x2c2c2c] } },
  { id: 'warsaw', name: 'Warsaw', price: 1000, unlock: { level: 18 }, recipe: { photo: JERSEY, filter: 'grayscale(.8) sepia(.3) brightness(.9)', pattern: 'urban', colors: [0x8a8070, 0x5c5548, 0xb0a690, 0x3a352e], scale: 1.4 } },
  { id: 'siberia', name: 'Siberia', price: 1250, unlock: { level: 21 }, recipe: { photo: LINEN, filter: 'grayscale(.9) brightness(1.3)', pattern: 'snow', colors: [0xd8dcdc, 0x9aa2a4, 0x5d666a] } },
  { id: 'yukon', name: 'Yukon', price: 1250, unlock: { level: 24 }, recipe: { photo: LINEN, filter: 'grayscale(.7) sepia(.2) brightness(1.15)', pattern: 'snow', colors: [0xc7c3b6, 0x7f7a6c, 0x4c4a40], scale: 1.4 } },
  { id: 'flora', name: 'Flora', price: 1500, unlock: { level: 27 }, recipe: { photo: LINEN, filter: 'hue-rotate(-120deg) saturate(.7) brightness(.85)', pattern: 'flora', colors: [0x4f6b34, 0x8ca050, 0x2c3d1d, 0xb7b06a] } },
  { id: 'blossom', name: 'Blossom', price: 2000, unlock: { level: 31 }, recipe: { photo: JERSEY, filter: 'grayscale(.6) brightness(.7)', pattern: 'blossom', colors: [0x3a3438, 0xe8a8c0, 0xf6e0ea, 0x9a4a68] } },
  { id: 'red_tiger', name: 'Red Tiger', price: 3000, unlock: { level: 36 }, recipe: { photo: LINEN, filter: 'hue-rotate(-30deg) saturate(1.4) brightness(.8)', pattern: 'tiger', colors: [0xa8321e, 0x1a0d0a, 0xd2643a] } },
  { id: 'gold', name: 'Gold', price: 50000, unlock: { level: 44 }, tier: 'special', recipe: { photo: METAL, filter: 'sepia(1) saturate(3.2) hue-rotate(-12deg) brightness(1.15)', pattern: 'metal', colors: [0xd8a838, 0xffe58a, 0x8a6418] } },
  { id: 'ice', name: 'Ice', price: 7500, unlock: { prestige: 1 }, tier: 'special', recipe: { photo: METAL, filter: 'grayscale(.5) hue-rotate(10deg) brightness(1.35)', pattern: 'ice', colors: [0xa8d8f0, 0xeafaff, 0x4a8cc0] } },
  { id: 'dragon', name: 'Dragon', price: 15000, unlock: { prestige: 3 }, tier: 'special', recipe: { photo: METAL, filter: 'grayscale(.4) brightness(.6)', pattern: 'dragon', colors: [0x2a1414, 0xc83a1c, 0xf0a030, 0x0e0808] } },
];

/**
 * Modern Warfare 2's camos, in MW2's menu order, with MW2's unlocks (CoD Wiki, "Weapon
 * Camouflage" MW2 section and "Call of Duty: Modern Warfare 2 Challenges"): Desert and Arctic
 * from the start, then the Expert challenges, headshots with that weapon: I 5 Woodland, II 15
 * Digital, III 30 Urban, IV 75 Blue Tiger, V 150 Red Tiger, VI 250 Fall. Primary weapons only.
 *
 * Looks (patterns painted in `src/client/features/economy/paint.ts`):
 * - Desert: tan three-colour brush-stroke desert.
 * - Arctic: white with light and mid grey splinter shards and a few dark flecks.
 * - Woodland: ERDL leaf pattern, light/dark green with tan strokes and black branches.
 * - Digital: MARPAT-style pixel clusters in dark greys (MW2's is darker than CoD4's).
 * - Urban: ERDL in faded red, white, grey and black.
 * - Blue Tiger: Vietnam tigerstripe in two blues (a light base, dark stripes).
 * - Red Tiger: tigerstripe, bold black stripes on a deep red.
 * - Fall: autumn foliage hunting camo: orange, yellow and red-brown leaves and black twigs on brown.
 */
export const MW2_CAMOS: CamoDef[] = [
  { id: 'mw2_desert', name: 'Desert', collection: 'mw2', price: 0, weaponChallenge: {}, recipe: { photo: JERSEY, filter: 'sepia(.7) saturate(.8) brightness(1.08)', pattern: 'erdl', colors: [0xcdb68a, 0xa98d5e, 0x7c6142, 0xe2d4b0], scale: 1.25 } },
  { id: 'mw2_arctic', name: 'Arctic', collection: 'mw2', price: 0, weaponChallenge: {}, recipe: { photo: LINEN, filter: 'grayscale(1) brightness(1.35)', pattern: 'splinter', colors: [0xdfe3e4, 0xaab1b5, 0x767e83, 0x2e3336] } },
  { id: 'mw2_woodland', name: 'Woodland', collection: 'mw2', price: 0, weaponChallenge: { headshots: 5, title: 'Expert I' }, recipe: { photo: LINEN, filter: 'hue-rotate(-150deg) saturate(.55) brightness(.85)', pattern: 'erdl', colors: [0x7d8a52, 0x3e5230, 0xa89468, 0x1c1d16] } },
  { id: 'mw2_digital', name: 'Digital', collection: 'mw2', price: 0, weaponChallenge: { headshots: 15, title: 'Expert II' }, recipe: { photo: JERSEY, filter: 'grayscale(.85) brightness(.8)', pattern: 'marpat', colors: [0x6a6f72, 0x8e9497, 0x41464a, 0x1e2124] } },
  { id: 'mw2_urban', name: 'Urban', collection: 'mw2', price: 0, weaponChallenge: { headshots: 30, title: 'Expert III' }, recipe: { photo: JERSEY, filter: 'grayscale(.7) brightness(.95)', pattern: 'erdl', colors: [0xa4a29e, 0x9a5a50, 0xdcd9d2, 0x262626] } },
  { id: 'mw2_blue_tiger', name: 'Blue Tiger', collection: 'mw2', price: 0, weaponChallenge: { headshots: 75, title: 'Expert IV' }, recipe: { photo: LINEN, filter: 'grayscale(.5) hue-rotate(190deg) saturate(1.3) brightness(.85)', pattern: 'tigerstripe', colors: [0x4f78b0, 0x16264a, 0x2f4f86] } },
  { id: 'mw2_red_tiger', name: 'Red Tiger', collection: 'mw2', price: 0, weaponChallenge: { headshots: 150, title: 'Expert V' }, recipe: { photo: LINEN, filter: 'grayscale(.4) sepia(.4) hue-rotate(-30deg) saturate(2) brightness(.8)', pattern: 'tigerstripe', colors: [0xb0221a, 0x120606, 0x6e120e] } },
  { id: 'mw2_fall', name: 'Fall', collection: 'mw2', price: 0, weaponChallenge: { headshots: 250, title: 'Expert VI' }, recipe: { photo: LINEN, filter: 'sepia(.6) saturate(1.2) brightness(.8)', pattern: 'fall', colors: [0x4a3018, 0xd4661c, 0xe0a82a, 0x8a3416, 0x120e0a] } },
];

/**
 * The Mastery ladder (ours): hard per-gun challenges counted from that gun's own career record, so
 * each gun has a long-term goal. Fits every classable primary and secondary (not the knife,
 * launchers, specials or wonder weapons). Tiers:
 * - Oxide (150 kills): rusted, oxidised orange-brown metal. Static.
 * - Static (75 headshots): black and white TV-noise grain. Static (the picture, not the motion).
 * - Ember (25 double kills, both kills with this gun): charred black metal, orange cracks whose
 *   glow pulses slowly.
 * - Nightglass (10 lives whose 5th kill was with this gun): glossy black, thin light lines that
 *   drift across it.
 * - Aurora (all four above on this gun): green / teal / violet bands that flow along the gun.
 * - Prism (Aurora on 10 different guns, account-wide; then on every gun it fits): an iridescent
 *   rainbow sheen whose hue turns over time.
 */
export const MASTERY_CAMOS: CamoDef[] = [
  { id: 'mastery_oxide', name: 'Oxide', collection: 'mastery', price: 0, weaponChallenge: { kills: 150, title: 'Mastery I' }, recipe: { photo: METAL, filter: 'sepia(.9) saturate(1.6) hue-rotate(-18deg) brightness(.75)', pattern: 'oxide', colors: [0x6a3a1c, 0xa4521e, 0x3a2416, 0xc87a3a, 0x4e5048] } },
  { id: 'mastery_static', name: 'Static', collection: 'mastery', price: 0, weaponChallenge: { headshots: 75, title: 'Mastery II' }, recipe: { photo: METAL, filter: 'grayscale(1) contrast(1.3)', pattern: 'static', colors: [0x2a2a2a, 0xe8e8e8, 0x0c0c0c, 0x8a8a8a] } },
  { id: 'mastery_ember', name: 'Ember', collection: 'mastery', price: 0, weaponChallenge: { doubles: 25, title: 'Mastery III' }, recipe: { photo: METAL, filter: 'grayscale(1) brightness(.35)', pattern: 'ember', colors: [0x161210, 0x2a2220, 0xff7a1a, 0xffd060], fx: { glow: 0.35, pulse: 0.75, pulseHz: 0.35, key: [0.35, 0.7] } } },
  { id: 'mastery_nightglass', name: 'Nightglass', collection: 'mastery', price: 0, weaponChallenge: { fives: 10, title: 'Mastery IV' }, recipe: { photo: METAL, filter: 'grayscale(1) brightness(.3) contrast(1.4)', pattern: 'nightglass', colors: [0x07080c, 0x1a1e2a, 0xbfe6ff, 0x6a7cff], fx: { scroll: [0.06, 0.02], glow: 0.7, pulse: 0.2, pulseHz: 0.5, key: [0.4, 0.75] } } },
  { id: 'mastery_aurora', name: 'Aurora', collection: 'mastery', price: 0, weaponChallenge: { camos: ['mastery_oxide', 'mastery_static', 'mastery_ember', 'mastery_nightglass'], title: 'Mastery' }, recipe: { photo: METAL, filter: 'grayscale(1) brightness(.5)', pattern: 'aurora', colors: [0x0a1020, 0x2ee88a, 0x18b8c0, 0x8a4ae8, 0x5af0c8], fx: { scroll: [0.08, 0], glow: 0.35, key: [0.35, 0.8] } } },
  { id: 'mastery_prism', name: 'Prism', collection: 'mastery', price: 0, weaponChallenge: { gunsWith: { camo: 'mastery_aurora', guns: 10 }, title: 'Grand Mastery' }, recipe: { photo: METAL, filter: 'grayscale(1) brightness(1.1)', pattern: 'prism', colors: [0x202028, 0xff4a6a, 0xffd24a, 0x4aff8a, 0x4ac8ff, 0xb44aff], fx: { scroll: [0.04, 0.04], glow: 0.25, key: [0.6, 0.95], hueHz: 0.12 } } },
];

CAMOS.push(...MW2_CAMOS, ...MASTERY_CAMOS);

export const CAMO_BY_ID = indexById(CAMOS);

/** The global CoD Points camos (everything outside a collection), in list order. */
export const GLOBAL_CAMOS: CamoDef[] = CAMOS.filter((c) => !c.collection);

/** Display name that can't be confused with a global camo of the same name ("Woodland (MW2)"). Mastery names are unique. */
export const camoName = (def: CamoDef | undefined): string => (!def ? 'None' : def.collection === 'mw2' ? `${def.name} (MW2)` : def.name);
