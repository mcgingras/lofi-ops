# Cracked (Black Ops, 2010): layout reference

What `src/shared/maps/cracked.ts` is built from. Coordinates are our metres: +x east, +z south
(north is up on every overhead here and in the game's minimap), y up. The origin is overhead pixel
(208, 247) in the middle of the Main Boulevard / Cracked Center crossing. Yaw 0 faces north (-z).

## Sources

- Call of Duty Wiki, Cracked: https://callofduty.fandom.com/wiki/Cracked (`mp_cracked`, Huế City,
  Vietnam, 1968 Tet Offensive, MACV-SOG vs. NVA; basis of the singleplayer mission *The Defector*).
  Facts used: Domination B sits in the bombed-out cracked central buildings/rubble; Asian sampan
  boats behind the SOG (north) spawn; wall clock beside the ground-floor staircase in the NW house;
  Full Metal Jacket homage signs (`MỸ TOÀN` above the NW tiled house, `TÂM PHƯƠNG` on a SE backdrop
  building).
- BO1 colour overhead with an A1..E5 grid (Prima-guide style), 512 px (`Map_Cracked_BO.png`):
  used directly to trace `CRACKED_OUTLINE_PX`, all building footprints, roads, vehicles, stairs, and
  courtyards via `px(x)` / `pz(y)`.
- BO1 minimap, 512 px (`Cracked_minimap_BO.png`): cross-checked interior wall geometry, stair
  locations, and street widths.
- BO1 bird's-eye view (`Bird's Eye View Cracked BO.png`, looking south from the north riverfront):
  verified building heights, the green military truck in B2/C2, the blown-out checkered-floor B3
  building, the exterior east stairs on C3 Center Hall, the stone monument pedestal and scalloped
  Teal Corner Villa in C4, the wrecked bus and burnt red-brick ruins in D2, and the L-shaped
  terracotta clay-tile gabled manor in D3.
- BO1 loading screen (`Bare Load Screen Cracked BO.jpg`, looking north-east from the south-west bus
  street): verified the wrecked Vietnam city bus and concrete blast barrier on the left, the
  vertical red `RẠP HÁT` cinema sign on the west street, the bombed-out concrete pillars and broken
  upper slab spanning the central rubble mound with a flipped sedan at its base, and the pale teal
  `MỸ TOÀN` rooftop sign in the north-west background.

None of these Activision images were copied into the repo.

## Scale

We use `0.26 m` per pixel on the 512 px BO1 overhead (`CRACKED_SCALE = 0.26`), with origin at
overhead pixel `(208, 247)`:

- **Playable span**: overhead `x = 68..348` (`280 px = 72.8 m` east-west), `y = 38..456`
  (`418 px = 108.7 m` north-south); diagonal `130.8 m`.
- **Wrecked city bus (D2)**: `36 x 10 px` = `9.36 x 2.6 m` (matches a 1960s urban transit bus).
- **Green military truck (B2/C2)**: `24 x 9 px` = `6.24 x 2.34 m` (matches an M35 / GAZ cargo truck).
- **Wrecked sedans on Main Boulevard**: ~`16 px` = `4.2 m` long.
- **Main East-West Boulevard (C1..C4)**: `40 px` = `10.4 m` roadway width (curb to curb).
- **Colonial buildings**: `7–15 m` footprints, single-storey eaves `3.8–4.2 m`, two-storey floor at
  `3.4 m`, two-storey eaves at `6.6 m`.

## Layout in words

A dense, war-torn rectangle of Huế French-colonial shophouses, courtyards, and shell-cratered
boulevards running north-south from the Perfume River bank down to the NVA south plaza, bisected by
a wide east-west Main Boulevard and anchored in the middle by the shattered Cracked Center archway.

- **North Riverfront (Team 0 / SOG spawn, A2..A4).** A low damaged stone seawall overlooks the
  Perfume River, a wooden jetty to the north-west, and two sampan boats behind the spawn. Framed by
  the North River House (A3) and NW Long Shed (A2), opening into the NW Courtyard, the Green Truck
  N-S Avenue (Domination A), the B2 Workshop, and the NE L-Shaped brick ruins.
- **North Boulevard Frontage (B1..B4).** Four distinct buildings face south onto the Main Boulevard:
  the ochre NW Corner Shop (B1), the two-storey **Mỹ Toàn House** (B2, interior stairs with the wall
  clock, red `MỸ TOÀN` rooftop sign), the iconic **B3 Checkered-Floor Ruin** (open blown-out roof
  exposing the black-and-white tiled floor and L-shaped upper sniper deck), and the flat-roofed
  **NE Concrete Corner** (B4).
- **Main East-West Boulevard (C1..C4).** Spans the entire `72.8 m` width of the map from the west
  barricade to the east barricade, scattered with five wrecked cars, sandbag nests, street lamps,
  and overhead wires.
- **The Cracked Center (C1..C4).** Immediately south of the boulevard: the **RẠP HÁT Cinema** arcade
  (C1) on the west avenue, the two-storey **West Arch (C2)** blown open on its east side, the
  signature **Cracked Central Archway & Rubble Mound** (Domination B — four cracked concrete pillars
  holding a broken upper slab over a walkable stepped rubble mound and flipped grey car), the
  two-storey **Center Hall (C3)** with its exterior east staircase, and **East Monument Plaza (C4)**
  featuring the stone pedestal monument (S&D A) and the two-storey **Teal Corner Villa**.
- **South Bus Street, Burnt Ruins & Terracotta Manor (D1..E3).** South of the Cracked Center runs
  the bus street past the **Wrecked City Bus** (D2, S&D B) down to the roofless **Burnt Ruins** and
  South Brick Shop on the west, the two-storey L-shaped **Terracotta Manor** (D3, clay-tile gabled
  roofs and central interior staircase) in the middle, and the **SE Courtyard House & Shack**
  (D3/D4) on the east. Behind the manor sits the cobbled **South Spawn Plaza (Team 1 / NVA)** framed
  by two corner sheds and linked west to the long Cinema/SW flanking street.

## Callouts (approximate centres, metres)

| callout | grid | x, z | notes |
|---|---|---|---|
| North Riverfront (SOG) | A3/A4 | `22.9, -46.5` | Team 0 spawn yard; Perfume River & sampan boats north |
| North River House | A3 | `8.8, -46.0` | single-storey tin roof along north river edge |
| NW Long Shed | A2 | `-15.9, -42.1` | two-bay corrugated shed on NW edge |
| NW Courtyard | B2 | `-16.1, -29.9` | open cobbled yard, HQ 4 |
| Green Truck Avenue | B2/B3 | `0.0, -28.9` | N-S street with parked green cargo truck; Domination A (`0.0, -28.9`), HQ 5 |
| Mỹ Toàn House | B2 | `-17.9, -15.1` | 2F (`y = 3.4`), red `MỸ TOÀN` roof sign, wall clock by stairs |
| B3 Checkered Ruin | B3 | `11.2, -16.9` | 2F (`y = 3.4`) open-roof sniper deck over checkered floor |
| NE Concrete Corner | B4 | `29.1, -16.9` | flat-roofed battle-damaged corner block |
| Main Boulevard | C1..C4 | `0.0, -4.4` | 72.8 m E-W avenue, 5 wrecked cars, sandbags, HQ 2 |
| RẠP HÁT Cinema | C1 | `-30.7, 3.6` | west arcade with vertical red cinema sign |
| West Arch (C2) | C2 | `-15.6, 8.3` | 2F (`y = 3.4`) blown open east onto central crater |
| Cracked Center (Archway) | C2/C3 | `-3.6, 4.4` | Domination B (`-3.6, 4.4`), HQ 1; rubble mound (`y = 1.14`) & flipped car |
| Center Hall (C3) | C3 | `10.4, 8.3` | 2F (`y = 3.4`) via iconic exterior east staircase |
| East Monument Plaza | C4 | `24.7, 6.8` | stone pedestal monument, S&D A (`25.0, 2.3`), HQ 3 |
| Teal Corner Villa | C4 | `32.8, 8.6` | 2F (`y = 3.4`) weathered teal stucco & scalloped parapet |
| Wrecked City Bus | D2 | `-14.0, 19.2` | shattered bus & barrier on south-west street; S&D B (`-18.2, 16.4`), HQ 6 |
| Burnt Ruins | D2 | `-15.9, 28.9` | roofless charred brick shell with wrecked teal sedan, HQ 8 |
| Terracotta Manor | D3 | `3.1, 32.5` | L-shaped 2F (`y = 3.4`) clay-tile gabled villa, interior stairs |
| SE Courtyard | D3/D4 | `15.9, 24.7` | dark-tile house & east courtyard shack |
| South Spawn Plaza (NVA) | E2/E3 | `8.3, 46.8` | Team 1 spawn behind Terracotta Manor; Domination C (`-6.2, 34.6`), HQ 7 |

## Key distances

- **North SOG spawn to South NVA spawn**: `76.8 m` minimum straight-line separation (`~96 m` centre
  to centre; `~14 s` sprinting down the central avenue).
- **Domination A**: `12.2 m` from nearest Team 0 spawn, `71.0 m` from Team 1.
- **Domination B (Cracked Center)**: `41.3 m` from nearest Team 0 spawn, `39.7 m` from Team 1
  (`3.8%` delta — practically equidistant).
- **Domination C**: `10.5 m` from nearest Team 1 spawn, `70.3 m` from Team 0.
- **S&D sites from Attackers (North)**: Site A (East Monument Plaza) `45.3 m`, Site B (Wrecked Bus
  Street) `58.4 m`.
- **Main Boulevard end to end**: `72.8 m` east-west.

## Sightlines

- **Main Boulevard E-W**: open end-to-end across the wrecked cars from West Avenue (`-30.7, -2.3`)
  to East Monument approach (`26.5, -2.3`).
- **N-S Avenue down to Boulevard**: east lane runs clear from Riverfront (`1.6, -35.6`) past the
  Green Truck down to Main Boulevard (`1.6, -9.1`).
- **Elevated power positions over the center**:
  - Mỹ Toàn 2F south windows overlook the Main Boulevard and West Arch.
  - B3 Checkered Ruin 2F south gallery overlooks Main Boulevard and C3 Center Hall.
  - C2 West Arch 2F blown-out east wall looks directly down onto Domination B & the rubble mound.
  - C3 Center Hall 2F west opening looks directly down onto Domination B & West Arch.
  - Terracotta Manor 2F north windows watch the Wrecked Bus street and C2/C3 approaches.
  - Teal Corner Villa 2F west windows watch East Monument Plaza and S&D A.
- **Spawn protection**: North Riverfront (Team 0) and South Spawn Plaza (Team 1) have zero direct
  line of sight across the urban core.

## Spawns and objectives

- **TDM**: 10 Team 0 (MACV-SOG) spawns across the North Riverfront & NW yard; 10 Team 1 (NVA)
  spawns across the South Spawn Plaza, Terracotta Manor rear, and SW alley (all `> 2 m` apart
  intra-team, `> 76 m` inter-team).
- **FFA**: 18 spawns distributed across streets, courtyards, and 4 upper-storey vantage rooms.
- **Domination**: A on Green Truck Avenue, B in the Cracked Center Archway, C in the South
  courtyard between Burnt Ruins and Terracotta Manor (all radius `3.0 m`).
- **S&D**: Attackers (8) at North Riverfront, Defenders (8) at South Plaza; Site A at East Monument
  Plaza (`radius 1.6`), Site B beside the Wrecked City Bus (`radius 1.6`).
- **Headquarters**: 8 points (`hq1..hq8`, radius `3.0–3.2 m`) cycling through Cracked Center, Main
  Boulevard, Monument Plaza, NW Courtyard, Green Truck Avenue, Bus Street, South Manor Courtyard,
  and Burnt Ruins.
- **Time presets**: `haze` (default — smoky overcast 14:30 Huế afternoon) and `sunset` (17:50 Tet
  Offensive dusk).
