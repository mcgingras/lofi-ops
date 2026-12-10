/**
 * Map registry (owners: maps-bo, maps-mw2). `build()` returns MapData; use `getMapData(id)`, which
 * builds once and caches. `inspiredBy` keeps the original for any future rename.
 */
import { buildArray } from '../maps/array';
import { buildBlackout } from '../maps/blackout';
import { buildCracked } from '../maps/cracked';
import { buildCrisis } from '../maps/crisis';
import { buildEstate } from '../maps/estate';
import { buildAfghan } from '../maps/afghan';
import { buildFiringRange } from '../maps/firingrange';
import { buildGrid } from '../maps/grid';
import { buildHanoi } from '../maps/hanoi';
import { buildHavana } from '../maps/havana';
import { buildHijacked } from '../maps/hijacked';
import { buildHighrise } from '../maps/highrise';
import { buildJungle } from '../maps/jungle';
import { buildLaunch } from '../maps/launch';
import { buildNacht } from '../maps/nacht';
import { buildNuketown } from '../maps/nuketown';
import { buildRadiation } from '../maps/radiation';
import { buildRust } from '../maps/rust';
import { buildScrapyard } from '../maps/scrapyard';
import { buildSummit } from '../maps/summit';
import { buildTerminal } from '../maps/terminal';
import { buildWmd } from '../maps/wmd';
import { buildYard } from '../maps/yard';
import type { MapData } from '../maps/types';
import { MODE_BY_ID, MODES } from './modes';
import { indexById } from './registry';

export interface MapDef {
  id: string;
  name: string;
  inspiredBy: string;
  build(): MapData;
  /** Mode ids this map supports. */
  modes: string[];
  /** `huge`: Blackout's 100-player map (tests that flood or nav-grid every map skip it or split it into regions). */
  size: 'small' | 'medium' | 'large' | 'huge';
  /** Menu preview image (optional). */
  preview?: string;
}

/**
 * Mode ids a map is built for, kept to the modes that exist right now (maps-mw2 maps carry
 * Domination / S&D / HQ data before the modes area registers those modes; they light up then).
 */
const supported = (...ids: string[]) => ids.filter((id) => MODE_BY_ID.has(id));
/** Team/FFA/objective modes the maps-mw2 maps carry data for, Infected (TDM/FFA spawns), plus every wager mode (spawns only). */
const mw2Modes = () => [...supported('tdm', 'ffa', 'dom', 'sd', 'hq', 'kc', 'infected'), ...MODES.filter((m) => m.playlist === 'wager').map((m) => m.id)];

/**
 * The maps-bo maps support every registered mode: they carry TDM/FFA spawns (also Kill Confirmed and
 * the wagers), `objectives.dom` A/B/C, `objectives.sd` A/B with `modeSpawns.sd`, and `objectives.hq`.
 * Taken from MODES so objective modes join the list as soon as the modes area registers them.
 */
const BO_MODES = MODES.map((m) => m.id).filter((id) => id !== 'zombies' && id !== 'blackout');
/** Maps with a Zombies layer (src/shared/maps/zombies/<id>.ts: wall-buys, box spots, perk machines, zombie spawns). */
const withZombies = (modes: string[]) => [...modes, 'zombies'];

export const MAPS: MapDef[] = [
  { id: 'yard', name: 'Yard', inspiredBy: 'Original (approved look prototype)', build: buildYard, modes: withZombies(['tdm', 'ffa', 'dom', 'sd', 'hq', 'kc', 'infected']), size: 'small' },
  // maps-mw2
  { id: 'rust', name: 'Rust', inspiredBy: 'Rust (Call of Duty: Modern Warfare 2, 2009)', build: buildRust, modes: mw2Modes(), size: 'small' },
  { id: 'scrapyard', name: 'Scrapyard', inspiredBy: 'Scrapyard (Call of Duty: Modern Warfare 2, 2009)', build: buildScrapyard, modes: mw2Modes(), size: 'medium' },
  { id: 'afghan', name: 'Afghan', inspiredBy: 'Afghan (Call of Duty: Modern Warfare 2, 2009): the C-130 crash site in a desert canyon, the Cave, the Bunkers, the Poppy Fields, the Batteries and the Walkway', build: buildAfghan, modes: mw2Modes(), size: 'large' },
  { id: 'highrise', name: 'Highrise', inspiredBy: 'Highrise (Call of Duty: Modern Warfare 2, 2009): the skyscraper rooftop with the two office buildings, the Pit and its tunnels, the Helipad and the cranes', build: buildHighrise, modes: mw2Modes(), size: 'medium' },
  { id: 'terminal', name: 'Terminal', inspiredBy: 'Terminal (Call of Duty: Modern Warfare 2, 2009), full map: Security, Shopping, Bookstore, Burger Town, the Lounges, Maintenance, the apron and the walk-through plane', build: buildTerminal, modes: mw2Modes(), size: 'large' },
  { id: 'estate', name: 'Estate', inspiredBy: 'Estate (Call of Duty: Modern Warfare 2, 2009): the hillside safehouse Lodge, Greenhouse, Workshop, Substation, Garage, Waterfall and Boathouse', build: buildEstate, modes: mw2Modes(), size: 'large' },
  // maps-bo: Black Ops 1 recreations. Objective data: dom A/B/C, sd A/B (+ modeSpawns.sd), hq points.
  { id: 'nuketown', name: 'Nuketown', inspiredBy: 'Call of Duty: Black Ops (2010), Nuketown', build: buildNuketown, modes: withZombies(BO_MODES), size: 'small' },
  { id: 'firingrange', name: 'Firing Range', inspiredBy: 'Call of Duty: Black Ops (2010), Firing Range', build: buildFiringRange, modes: withZombies(BO_MODES), size: 'medium' },
  { id: 'hanoi', name: 'Hanoi', inspiredBy: 'Call of Duty: Black Ops (2010), Hanoi (night): the NVA prison and the barricaded street outside it', build: buildHanoi, modes: BO_MODES, size: 'medium' },
  { id: 'summit', name: 'Summit', inspiredBy: 'Call of Duty: Black Ops (2010), Summit: the Soviet listening post on a Ural mountaintop (Control room, Gallery, Tower, Cable Car and Gondola, Catwalk)', build: buildSummit, modes: BO_MODES, size: 'medium' },
  { id: 'hijacked', name: 'Hijacked', inspiredBy: 'Call of Duty: Black Ops II (2012), Hijacked: the superyacht at sea (bow, stern pool, cabins, central deck, below-deck passage)', build: buildHijacked, modes: BO_MODES, size: 'small' },
  { id: 'jungle', name: 'Jungle', inspiredBy: 'Call of Duty: Black Ops (2010), Jungle (mp_havoc): the river valley village, the Bridge, the Lookout and the Ruins', build: buildJungle, modes: BO_MODES, size: 'medium' },
  // Zombies only (no data for any other mode): only the Zombies map picker lists it.
  { id: 'nacht', name: 'Nacht der Untoten', inspiredBy: 'Call of Duty: World at War (2008), Nacht der Untoten (re-released in Black Ops): the abandoned bunker on the airfield', build: buildNacht, modes: ['zombies'], size: 'small' },
  // Blackout only: the classic maps' landmarks stitched into one big island.
  { id: 'blackout', name: 'Blackout', inspiredBy: 'Call of Duty: Black Ops 4 (2018), Blackout: the classic maps stitched into one big battle royale map', build: buildBlackout, modes: ['blackout'], size: 'huge' },
  { id: 'launch', name: 'Launch', inspiredBy: 'Call of Duty: Black Ops (2010), Launch: the Baikonur cosmodrome pad (rocket, flame trench, stair towers, the track, the Centrifuge, the Fuel Yard)', build: buildLaunch, modes: BO_MODES, size: 'large' },
  { id: 'wmd', name: 'WMD', inspiredBy: 'Call of Duty: Black Ops (2010), WMD (mp_russianbase): the snowy Mount Yamantau Nova-6 facility (Central Processing, curved rail track, Building 3, East Wing, silos)', build: buildWmd, modes: BO_MODES, size: 'large' },
  { id: 'grid', name: 'Grid', inspiredBy: 'Call of Duty: Black Ops (2010), Grid (mp_duga): the snowy Soviet electrical substation under the Duga-1 radar array (transformers, Control, Shower hall, Office, Pripyat monument)', build: buildGrid, modes: BO_MODES, size: 'medium' },
  { id: 'array', name: 'Array', inspiredBy: 'Call of Duty: Black Ops (2010), Array (mp_array): the snowy Ural satellite relay base (Roundhouse & giant parabolic dish, Operations, Watchtower, Barracks, Bunkers)', build: buildArray, modes: BO_MODES, size: 'large' },
  { id: 'cracked', name: 'Cracked', inspiredBy: 'Call of Duty: Black Ops (2010), Cracked (mp_cracked): the war-torn Huế city streets (Perfume River seawall, Cracked archway, Mỹ Toàn house, Rạp Hát cinema, wrecked bus, Terracotta manor)', build: buildCracked, modes: BO_MODES, size: 'large' },
  { id: 'havana', name: 'Havana', inspiredBy: 'Call of Duty: Black Ops (2010), Havana (mp_havana): sunlit Old Havana colonial streets (Main Boulevard, Hotel El Bolivar, La Cantina, Fountain Plaza, Malecón vista, Sniper Houses)', build: buildHavana, modes: BO_MODES, size: 'medium' },
  { id: 'radiation', name: 'Radiation', inspiredBy: 'Call of Duty: Black Ops (2010), Radiation (mp_radiation): the Soviet uranium refinery (central Blast Doors & underground tunnel, Control Room, twin reaction tanks, Building 4, ore conveyor)', build: buildRadiation, modes: BO_MODES, size: 'medium' },
  { id: 'crisis', name: 'Crisis', inspiredBy: 'Call of Duty: Black Ops (2010), Crisis (mp_crisis): the Cuban coastal missile base (North Beach & landing craft, central coastal warhead bunker, Cuban HQ, Rocket-Head warehouse, chimney balcony)', build: buildCrisis, modes: BO_MODES, size: 'large' },
];

export const MAP_BY_ID = indexById(MAPS);

const cache = new Map<string, MapData>();

/** Built MapData for an id (cached). Throws for unknown ids. */
export function getMapData(id: string): MapData {
  let m = cache.get(id);
  if (!m) {
    const def = MAP_BY_ID.get(id);
    if (!def) throw new Error(`unknown map: ${id}`);
    cache.set(id, (m = def.build()));
  }
  return m;
}

/** Maps that support a mode. */
export const mapsForMode = (mode: string) => MAPS.filter((m) => m.modes.includes(mode));
