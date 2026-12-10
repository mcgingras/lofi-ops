# Array (Black Ops, 2010): layout reference

What `src/shared/maps/array.ts` is built from. Coordinates are our metres: +x east, +z south
(north is up on every overhead here and in the game's minimap), y up. The origin `(0, 0)` sits at
overhead pixel `(236, 246)`, the hub of the giant central parabolic radar dish (the Roundhouse
centre sits at `(-0.5, 0)`). Yaw 0 faces north (`-z`).

## Sources

- Call of Duty Wiki, Array: https://callofduty.fandom.com/wiki/Array — Soviet listening and
  numbers-broadcast relay station on Mount Yamantau (1968, Black Ops vs. Spetsnaz, console id
  `mp_array`, linked to the single-player mission *WMD*). Facts used: medium-large snow-covered
  hillside terrain centred around the raised giant parabolic relay dish and surrounding Soviet
  outbuildings; north sniper watchtower on the northern ridge flanked by snowy pine cover;
  bunk-bed barracks room with a wall power box; power pylon and lines north of the compound.
- BO1 colour overhead with an A1..E5 grid (Prima-guide style), 512 px (`Map_Array_BO.png`).
- BO1 in-game minimap, 512 px (`Array_minimap_BO.png`).
- BO1 bird's-eye overview (`Overview_Array_BO.png`, looking south-southwest from the northern power
  pylon over the A2/B2 rocky ridge, B3 formwork construction building, octagonal Roundhouse +
  half-plated parabolic dish + NE elevator shaft, red-brick ribbed-roof Barracks, twin C1 fuel
  tanks, secondary radar dish and D2 tracked crawler crane).
- BO1 loading screen (`Bare_Load_Screen_Array_BO.jpg`, looking west across the East Yard between the
  two sloped-side Quonset concrete Bunker Garages past the yellow tracked Snowcat, twin horizontal
  grey fuel tanks, red/white lattice radio mast and red-brick Barracks up to the colossal dish).
- Xbox 360 BO1 Array walkthrough footage (19 reference captures verifying the terraced hillside
  elevation, concrete retaining wall plateau under the Roundhouse, enclosed 2F Control Room with
  acoustic ceiling tiles & 360° panoramic sniper windows, 1F red-lit curved corridor & grate shaft,
  olive-green flat-roofed SW Control Annex with paired HVAC units, overhanging 2F Operations
  building, low-pitched roofed West Industrial Building with paired exterior fuel tanks, B3 timber
  formwork & scaffolding shell, sloped Quonset bunkers, and North Watchtower sightline across the
  dipped snowy hollow).

None of these Activision images are freely licensed, so none were copied into the repository.

## Scale & Terrain Elevation Tiers

We use **`ARRAY_SCALE = 0.27` m per pixel** (`3.70 px/m`) on the 512 px overhead, with pixel-to-world
helpers `px(x) = (x - 236) * 0.27` and `pz(y) = (y - 246) * 0.27`.

Array is built on **three cleanly partitioned, non-overlapping hillside snow elevation tiers**
connected by wide, comfortable `k.ramp` slopes (slope `0.20–0.25`, zero vertical cliff traps and
zero z-fighting):

| Tier | Elevation `y` (m) | Footprint & Landmarks | Connecting Slopes |
|---|---|---|---|
| **Tier 0: Low Basin** | `0.0` | SW Spawn Road (`D1–E2`), Crawler Crane (`D2`), Twin C1 Fuel Tanks, Secondary Dish, West Industrial Building (`C1–C2`), Guard Cabins (`A2–B1`), East Paved Plaza, Snowcat, NE & East Quonset Bunkers (`B4`, `C4–C5`), Team 1 Spawn | West Hillside Ramp (`x: -27..-22`, `+x`), East Hillside Ramp (`x: 33..38`, `-x`), SW Road Ramp (`z: 22.5..28.0`, `-z`) |
| **Tier 1: Mid Hillside Terrace** | `1.2` | Core hillside (`x: -22..33, z: -52..22.5`): NW Operations 1F (`B2`), SW Control Annex 1F (`C2–D2`), B3 Unfinished Construction Building, C4 L-Office & Radio Mast, Red-Brick Barracks (`C3–C4`), and the dipped Mid-North Snowy Hollow (`z: -30..-22`) | 4-way Roundhouse concrete approach ramps (`1.2 -> 2.4`, `4.8 m` run) and 2 wide North Ridge snow slopes (`1.2 -> 2.4`, `6.0 m` run) |
| **Tier 2A: Central Roundhouse Plateau** | `2.4` | Raised concrete retaining-wall plateau (`x: -10.5..10.5, z: -10.0..10.0`) carrying the Central Roundhouse & Giant Parabolic Dish | North, South, West & East concrete ramps (`6.0 m` wide, slope `0.25`) |
| **Tier 2B: North Watchtower Ridge** | `2.4` | North wooded hillside (`x: -3.0..27.0, z: -52.0..-36.0`) carrying the A3 North Sniper Watchtower compound & flanking pine grove | Continuous South snow slope (`z: -36..-30`, `30 m` wide, `-z`) and East snow slope (`x: 27..33`, `-x`) |

Upper playable floors & vertical alignment:
- **SW Control Annex Roof (`y = 4.8`)** & **NW Operations 2F (`y = 4.8`)**: `3.6 m` above Tier 1 (`y = 1.2`).
- **Central Roundhouse Enclosed 2F Control Room (`y = 6.0`, ceiling `y = 9.4`)**: `3.6 m` above Tier 2A (`y = 2.4`), linked by interior stairs, East exterior scaffolding stairwell/balcony, and a short stair bridge climbing from the SW Control Annex roof (`4.8 -> 6.0`).
- **North Sniper Watchtower Platform (`y = 6.2`)**: `3.8 m` above Tier 2B (`y = 2.4`), putting snipers right level with the Roundhouse 2F Control Room (`y = 6.0`) looking straight across the dipped mid-north hollow (`y = 1.2`) through the snowy pines!
- **Parabolic Radar Dish**: pedestal drum `y = 9.65..14.5`, trunnion cradle `y = 15.6..21.2`, colossal `~28 m` half-plated open-lattice dish `y = 20.5..34.5`, aviation beacon `y = 35.8`.

Cross-checks at `0.27 m/px`:
- Playable outline (`ARRAY_OUTLINE`, 58 vertices): **121.5 m east–west** (`x = -52.4 .. 69.1`) ×
  **101.5 m north–south** (`z = -47.5 .. 54.0`).
- Team 0 (SW Spawn Road) to Team 1 (East Yard): `85.1 m` minimum straight-line separation.

## Layout in words

An irregular snowy Soviet mountain relay complex climbing up from the western and eastern basins
onto a central hillside terrace and two high plateaus — the central Roundhouse concrete plateau and
the northern Watchtower ridge:

- **Centre (Roundhouse & Giant Parabolic Dish, Plateau `y = 2.4`).** Raised on a concrete
  retaining-wall plateau (`-10.5..10.5, -10.0..10.0`) with four wide concrete approach ramps.
  **1F (`y = 2.4..5.75`)** features red-lit Soviet concrete corridors, four structural piers lined
  with `СВЯЗЬ` tape racks and consoles, a central metal-grate & hazard-striped shaft chamber
  (Domination B), wide doorways on all four sides, and an interior NW staircase to 2F.
  **Enclosed 2F Control Room (`y = 6.0..9.4`)** sits beneath an acoustic drop-tile ceiling and solid
  snow-covered roof, featuring wide 360° panoramic horizontal sniper windows, central pedestal drum
  ringed by grate & hazard trim, mainframe server racks, consoles, and a control desk. Two exterior
  balconies connect directly into 2F: an East scaffolding stairwell/balcony and a SW balcony bridged
  from the olive-green SW Control Annex roof (`y = 4.8 -> 6.0`). Above the 2F roof rise rooftop HVAC
  units, the cylindrical concrete drum pedestal, the tall NE concrete elevator/stair shaft tower,
  and the colossal half-plated open-lattice parabolic radar dish (`y = 20.5..34.5`) with its tripod
  feed horn and blinking red beacon.
- **SW Control Annex (`C2–D2`, `y = 1.2`).** Olive-green ribbed Soviet control shack
  (`-20.0..-11.5, 11.5..18.5`) sitting below the Roundhouse plateau, with a solid flat snow roof
  (`y = 4.8`), paired rooftop HVAC units, south exterior stairs (`1.2 -> 4.8`), and an overhead
  stair bridge climbing onto the Roundhouse 2F SW balcony (`4.8 -> 6.0`).
- **North-West (Operations, Rocky Ridge & Guard Cabins).** The two-storey concrete Operations /
  Broadcast Building (`-20.0..-4.5, -25.0..-15.5`, `y = 1.2`) features an overhanging 2F concrete
  cornice fascia, recessed 2F horizontal windows, interior stairs to `y = 4.8`, a south sniper
  balcony, and a solid flat snow roof (`y = 8.4`) with HVAC units, small dish, and beacon — tucked
  below the impassable snow-capped A2/B2 rocky mountain ridge. Down in the west basin (`y = 0.0`),
  two snow-roofed wooden Guard Cabins (`-33.5..-28.5, -34.2..-23.2`) anchor the NW flank.
- **North (Watchtower Compound & Power Pylon, Ridge `y = 2.4`).** High atop the northern ridge
  (A3, `10.0..20.4, -46.8..-38.4`) stands the Sniper Watchtower (`13.0..17.2, -46.2..-42.0`,
  platform `y = 6.2`) reached via a wide steel staircase from `z = -36.2`, with sandbag cover, a
  snow-covered canopy roof, and an east drop ledge. Snowy pines west of the compound provide
  counter-sniping concealment overlooking the dipped mid-north hollow (`y = 1.2`); beyond the north
  fence towers the 28 m steel transmission pylon and overhead cables.
- **East Half (Unfinished Building, L-Office, Barracks & Quonset Bunkers).** On the `y = 1.2`
  terrace sit the B3 Unfinished Construction Building (`9.5..22.5, -22.5..-15.0`) with timber
  formwork walls, exposed roof rafters, partial snow roof decking, and exterior south scaffolding;
  the snow-roofed C4 L-Office (`24.0..31.5, -9.5..-2.5`) beside the 18 m red/white Radio Mast; and
  the Red-Brick Barracks (`16.5..31.5, 6.5..15.5`) with its snow-striped ribbed metal roof, small
  rooftop dish, exterior wall ladder, interior bunks, and wall power box (S&D B). Down the smooth
  east snow slope in the Low Basin (`y = 0.0`), two trapezoidal sloped-side Quonset concrete vehicle
  bunkers (`B4` at `40.0..49.0, -20.0..-13.0` and `C4/C5` at `43.0..49.5, 2.5..14.0`, both with
  solid snow roofs and roll-up garage bays) flank the paved East Yard holding the yellow tracked
  Snowcat, twin horizontal fuel tanks, Domination C, and Team 1 (Spetsnaz) spawns.
- **West & South-West Basin (`y = 0.0`).** The West Industrial Building (`-39.5..-28.5, -6.5..1.5`)
  features concrete walls, a solid low-pitched dark snow-dusted gable roof, interior partition, and
  paired horizontal exterior fuel tanks. Around it sit Domination A (`-32.5, 6.0`), the twin
  cylindrical C1 Fuel Tanks (`-40.5, 8.2` & `-40.5, 17.6`), the Secondary Parabolic Dish
  (`-30.0, 17.5`), and the yellow tracked Crawler Crane (`-23.5, 33.6`) beside the Team 0 (Black
  Ops) South-West Spawn Road climbing smoothly up the SW snow slope toward the Annex.

## Callouts (approximate centres, metres)

| Callout | Grid | World `x, z` (m) | Floor `y` (m) | Notes |
|---|---|---|---|---|
| Roundhouse & Dish | C2–C3 | `-0.5, 0.0` | `2.4 / 6.0` | Plateau `2.4` (Dom B, HQ1); Enclosed 2F Control Room `6.0` (roof `9.4`); dish `20.5..34.5` |
| SW Control Annex | C2–D2 | `-15.8, 15.0` | `1.2 / 4.8` | Olive ribbed walls, snow roof + HVAC units (`4.8`), stairs + bridge to Roundhouse 2F, HQ8 |
| Operations Building | B2 | `-12.5, -20.0` | `1.2 / 4.8` | Overhanging 2F cornice, south sniper balcony (`4.8`), solid flat snow roof (`8.4`), HQ2 |
| A2/B2 Rocky Ridge | A2–B2 | `-11.0, -35.0` | `3.6..7.6` | Impassable snow-capped granite outcrop behind Operations |
| Guard Cabins | A2–B1 | `-31.0, -28.7` | `0.0` | Twin snow-roofed wooden NW flank cabins |
| North Watchtower | A3 | `15.1, -44.1` | `2.4 / 6.2` | High north ridge (`2.4`), platform (`6.2`) level with Roundhouse 2F, HQ7, pylon north |
| Unfinished Building | B3 | `16.0, -18.8` | `1.2` | Formwork hull, exposed rafters, partial snow roof decking & south scaffolding, HQ4 |
| L-Office & Radio Mast | C4 | `27.8, -6.0` | `1.2` | Snow-roofed comms shed; 18 m red/white mast at `(21.5, -2.5)` |
| Red-Brick Barracks | C3–C4 | `24.0, 11.0` | `1.2` | Ribbed snow roof, rooftop dish, wall ladder, bunks & power box, S&D B, HQ3 |
| NE Quonset Bunker | B4 | `44.5, -16.5` | `0.0` | Trapezoidal sloped-side concrete bunker, south garage bay, chimney, HQ6 |
| East Quonset Bunker | C4–C5 | `46.2, 8.5` | `0.0` | Trapezoidal sloped-side bunker, north & west bays flanking East Plaza |
| East Yard (Snowcat) | B5–C5 | `54.0, -3.0` | `0.0` | Team 1 (Spetsnaz) spawn; Snowcat `(46.2, -4.5)`, Dom C `(40.5, 8.5)` |
| West Industrial Bldg | C1–C2 | `-34.0, -2.5` | `0.0` | Low-pitched dark snow-dusted roof, paired exterior fuel tanks, HQ5 |
| Twin Fuel Tanks | C1 | `-40.5, 12.9` | `0.0` | Two `r = 3.0 m` vertical tanks (`z = 8.2, 17.6`), Dom A `(-32.5, 6.0)` |
| Secondary Dish | C2–D2 | `-30.0, 17.5` | `0.0` | Tilted parabolic dish on concrete plinth |
| Crawler Crane | D2 | `-23.5, 33.6` | `0.0` | Yellow tracked crane with rising NE lattice boom |
| SW Spawn Road | D1–E2 | `-30.0, 41.5` | `0.0` | Team 0 (Black Ops) spawn yard climbing SW snow slope |

## Key distances

- Team 0 (SW Spawn Road) to Team 1 (East Yard): `85.1 m` minimum straight-line separation.
- Domination A `(-32.5, 0.0, 6.0)`: `26.5 m` from nearest Team 0 spawn vs. `82.9 m` from Team 1.
- Domination B `(-0.5, 2.4, 0.0)`: `45.3 m` from nearest Team 0 spawn vs. `50.6 m` from nearest Team 1
  spawn (**10.5% difference**, balanced within 15%).
- Domination C `(40.5, 0.0, 8.5)`: `13.9 m` from nearest Team 1 spawn vs. `71.6 m` from Team 0.
- S&D Site A `(2.0, 1.2, -21.5)` is `66.0 m` from nearest Attacker; Site B `(24.0, 1.2, 11.0)` is
  `58.6 m` from nearest Attacker.

## Spawns and objectives (as placed)

- **TDM:** 10 Team 0 (Black Ops) spawns on the SW Spawn Road (`y = 0.0`) and 10 Team 1 (Spetsnaz)
  spawns in the East Yard (`y = 0.0`), all spaced `> 2.5 m` apart.
- **FFA:** 18 spawns distributed across every terrain tier (`0.0`, `1.2`, `2.4`) and upper vantage
  (Roundhouse 2F Control Room `6.0`, Operations 2F `4.8`, North Watchtower `6.2`).
- **Domination:** `A` (`-32.5, 0.0, 6.0`, r=3), `B` (`-0.5, 2.4, 0.0`, r=3) inside Roundhouse 1F,
  `C` (`40.5, 0.0, 8.5`, r=3) in the east courtyard.
- **Search & Destroy:** 8 Attackers (SW Yard) vs. 8 Defenders (East Yard); Site `A` (`2.0, 1.2, -21.5`,
  r=1.6) on the north terrace plaza; Site `B` (`24.0, 1.2, 11.0`, r=1.6) inside Red-Brick Barracks.
- **Headquarters:** 8 sites (`hq1..hq8`, r=2.6–3.0) rotating through every terrain tier and landmark.

## What is approximate

- The Roundhouse ground footprint and the angled east buildings (Unfinished Building, Barracks,
  Quonset Bunkers) are built axis-aligned on their traced centres to keep wall corners crisp,
  z-fight-free (`unresolved = 0`, `maxLevel = 2`), and completely free of rotated-slice collision
  pockets.
- The hillside terrain uses three crisp terraced elevation bands (`0.0`, `1.2`, `2.4 m`) linked by
  wide `k.ramp` snow and concrete slopes (`0.20–0.25` grade) rather than an irregular heightmap,
  giving authentic BO1 verticality and sightlines with zero seams or player traps.
- The North Sniper Watchtower climb uses a straight wide steel staircase (rather than a vertical
  ladder, since movement has no ladders), and the giant parabolic dish overhead is rendered from
  stepped radial panels and open truss bays (`collide: false`) high above player reach.
- Distant scenery beyond the mountain perimeter fence (outer pine groves, Mount Yamantau ridge
  backdrop cards, and the northern transmission pylon) is render-only.
