# Grid (Black Ops, 2010): layout reference

What `src/shared/maps/grid.ts` is built from. Coordinates are our metres: `+x` east, `+z` south
(north is up on the BO1 overhead and minimap), `y` up. Origin `(0, 0)` sits at overhead pixel
`(256, 248)` in C3, right between the North and South main buildings along the Main Road. Yaw `0`
faces north (`-z`).

## Sources

- Call of Duty Wiki, Grid (`mp_duga`): https://callofduty.fandom.com/wiki/Grid. Facts used: Soviet
  intelligence and power/comms station near Pripyat, Ukrainian SSR (1968), modelled on the Duga-1
  over-the-horizon radar array near Chernobyl; snow terrain, early-evening lighting with the sun
  setting behind western mountains; hangars on the west, snowy pine sniper woods on the east with
  a stone monument reading "ПРИПЯТЬ"; wall clock in the science lab beside Domination A; nuclear
  bomb aerodynamics poster inside the southern building; fighting concentrated around the mid truck
  and the two central buildings; two RC-XD vent landmarks (including the east-woods pipe).
- BO1 colour overhead with an A1..E5 grid (Prima-guide style), 512 px (`Map_Grid_BO.png`).
- BO1 in-game minimap, 512 px (`Grid_minimap_BO.png`).
- BO1 bird's-eye overview (`Bird's Eye View Grid BO.jpg`): shows roof materials (white snow vs.
  dark industrial slate roofs), the barrel-vaulted snow-covered west hangar, the shadow of the
  Duga-1 array, twin horizontal white fuel tanks, parked Soviet trucks and jeeps, and surrounding
  pine forest.
- BO1 loading screen (`Bare Load Screen Grid BO.jpg`): ground-level view from the SW Hangar Yard
  looking north — concrete arched Soviet hangar portal with twin dark Soviet stars on angled sloped
  buttresses, snow-capped concrete cover pedestal & pallet out front, two green UAZ-469 jeeps in the
  foreground, twin horizontal white fuel tanks on the right, the L-shaped brick Pump House with
  exhaust chimney ahead, the NW transformer gantries behind it, and the towering Duga-1 lattice wall
  with dipole cages, diagonal feed cables, and red aviation beacons along the western sky.
- 21 BO1 Xbox 360 in-game walkthrough screenshots verifying true elevation, facades, roofs, and
  interiors: raised East Woods & NE Spawn hillside (`y = 1.0 m`) sloping down past the concrete
  retaining wall toward the complex; West Arch Hangar ribbed vault tunnel with low entrance bollard
  stubs; NW Substation ribbed transformers & tall razor-wire concrete blast wall; Pump House tight
  frosted flanged-pipe room; North 1F tire-tracked concrete service corridor; North 2F Control Room
  (twin banks of red-rimmed circular-dial mainframe racks, central console desk, glowing blue backlit
  wall map screens, central concrete pillar with fire box, wall clock, yellow-striped concrete
  floor); yellow-brown vertical-tiled South Complex exterior facade with double green steel doors,
  yellow dumpster, and snow-covered lower roof parapet terraces; South 1F green-wainscoted hallway
  with glowing green `ВЫХОД` exit signs, white lockers, and backlit `ОСВЕЖАТЬ` drink machine; South
  2F East Office with green-wainscoted walls, venetian-blinded windows, rows of desks, cork bulletin
  boards, and dark wood-paneled end wall; and Main Road cantilevered T-shaped `"ПРИПЯТЬ"` monument
  with Soviet star beside the olive canvas-tarp truck.

None of these images are freely licensed, so none are copied into the repo.

## Scale

Using `GRID_SCALE = 0.25` m/px (`4.0 px/m`) on the 512 px BO1 overhead (`px(x) = (x - 256) * 0.25`,
`pz(y) = (y - 248) * 0.25`):

- **Playable outline span**: `x ∈ [-48.5, +53.0]` (`101.5 m` east–west across the East Gate spur;
  `85.5 m` across the main compound `x ∈ [-45.0, +40.5]`), `z ∈ [-39.0, +38.0]` (`77.0 m`
  north–south).
- **Vehicle cross-checks**:
  - Angled ZiL-131 cargo truck in C4 (`~30 × 10 px`) → `7.4 × 2.45 m` (real ZiL-131: `7.04 × 2.5 m`).
  - Central Mid Box Truck in C3 (`~25 × 10 px`) → `6.2 × 2.5 m`.
  - UAZ-469 jeeps in the SW Hangar Yard (`~16 × 7 px`) → `4.0 × 1.8 m` (real UAZ-469: `4.02 × 1.78 m`).
- **Building & lane cross-checks**:
  - Main east–west road: `4.8 m` wide (`z = -2.6 .. +2.2`).
  - North Main Building (Lab + North Hall + Two-Storey Control): `30.5 × 31.5 m`.
  - South Main Building (Shower Hall + Central Hall + Two-Storey Office + Annex): `39.0 × 21.5 m`.
  - Doorways `1.8–2.4 m` wide, `2.5–2.8 m` tall; interior stairs `2.3 m` wide (`6.0 m` run for
    `3.6 m` rise).

## Layout in words

An industrial Soviet radar and substation compound split horizontally by the snow-rutted **Main
Road** running west-to-east from the **West Arch Hangar** to the **East Checkpoint Gate**. Two
large, multi-wing, two-storey buildings frame the center north and south of the road, creating
classic window-to-window and mid-truck firefights, flanked by the **NW Transformer Substation** on
the west and the **East Wooded Sniper Field** on the east.

- **West & North-West (Transformer Grid, Pump House, Hangar Yard, SW Spawn Bay).** Beyond the
  west fence looms the 44 m tall **Duga-1 Radar Array** with glowing red beacons and feeder lines
  sweeping into the **NW Transformer Compound** (tall razor-wire concrete blast walls enclosing two
  concrete-plinth banks of ribbed high-voltage olive transformers with yellow warning plaques,
  porcelain bushings, and overhead steel gantries). South of the transformers sits the snow-roofed
  L-shaped brick **Pump House** with its exhaust chimney and tight frosted flanged-pipe interior.
  Along the southwest perimeter stands the concrete **West Arch Hangar** portal — angled sloped
  concrete buttresses bearing twin dark Soviet stars framing a recessed ribbed concrete vault tunnel
  with low bollard stubs and a snow-capped concrete cover pedestal & pallet out front — fronting the
  **SW Hangar Yard** (two UAZ-469 jeeps, twin horizontal white fuel tanks on a concrete cradle) and
  the walled **SW Spawn Bay** (team 0 spawn).
- **North Center (North Control Complex).** Three snow-roofed connected wings: the single-storey
  **West Science Lab** (Domination A right outside its west alley; analog wall clock inside), the
  **North Loading / Vehicle Service Corridor** (`1F` tire-tracked concrete corridor with overhead
  beams along the northern perimeter), and the raised **Two-Storey Control Overlook** on the east
  (`upper = 3.6 m`, `roof = 7.4 m`). Its interior stairs climb to the iconic **2F Control Room**
  featuring twin banks of red-rimmed circular-dial mainframe racks flanking the central console desk,
  glowing blue backlit wall map screens, a central concrete structural pillar with red alarm box,
  wall clock, yellow-striped concrete floor, wide panoramic windows facing south over Mid Truck and
  west over the Substation, and an east exterior grated **Drop Balcony** overlooking the East Alley.
  A small **Utility Shack** and parked grey Soviet sedan provide cover between the Lab and Main Road.
- **Center (Main Road & Mid Trucks).** The snow-rutted east–west road runs straight between the
  North and South complexes. The iconic **Mid Box Truck** sits at `x = -5.4 .. +0.8` right beside
  **Domination B** (`2.0, 1.2`), while the angled **East ZiL-131 Olive Canvas-Tarp Truck**
  (`21.5, 0.4`) blocks long road sightlines into the East Gate opposite the Pripyat monument.
- **South Center (South Complex & Boiler Shed).** Clad in weathered yellow-brown vertical facade
  tiles (`gr_tanTile`) with snow-covered roofs, double olive-green steel exterior doors and a yellow
  dumpster beside the road: the **West Shower & Locker Hall** (tiled interior, covered west entrance
  porch), the recessed **North Courtyard Alcove** with its square concrete air-vent block, the
  **Central South 1F Hallway** (green-wainscoted plaster, glowing green `ВЫХОД` exit signs, white
  lockers, backlit `ОСВЕЖАТЬ` drink vending machine, and the Soviet nuclear-drop aerodynamics poster),
  and the raised **Two-Storey East Office Overlook** (`upper = 3.6 m`, `roof = 7.2 m`) whose green-
  wainscoted 2F office houses venetian-blinded windows, rows of desks, cork bulletin boards, and a
  dark wood-paneled north executive room staring straight across Mid into North Control 2F. Both its
  west balcony and the **East Annex** (`x = 16.0..19.4, z = 13.5..21.5`) serve as walkable
  **snow-covered lower roof parapet terraces** (`y = 3.6 m`) edged by low brick parapets. Behind the
  West Shower Hall sits the **South-Central Yard** with the snow-roofed brick **Boiler Shed** and
  fuel tank.
- **East (East Alley, Elevated Wooded Sniper Hillside, Pripyat Monument, East Gate).** A concrete
  retaining wall with three wide openings separates North Control from the **East Woods & NE Spawn
  Hillside**, gently raised to `y = 1.0 m` (`x >= 17.0, z <= -11.0`) with wide smooth snow ramps
  sloping down west to the East Alley (`x = 13.15..17.0`) and south toward the Main Road
  (`z = -11.0..-6.0`). The hillside carries snowy pines, low boulders, the angled white UAZ van, the
  **NE Guard Shelter**, an east-fence RC-XD drainage pipe headwall, and **Domination C**
  (`28.0, 1.0, -13.5`). At road level beside the Main Road stands the cantilevered T-shaped concrete
  **Pripyat Monument** (`"ПРИПЯТЬ"` with carved Soviet star), the brick **East Woods Guardhouse**
  tucked flush against the hillside edge, and the **East Checkpoint Gate** spur (team 1 spawn).

## Callouts (approximate centres, metres)

| Callout | Overhead grid | World `(x, z)` | Notes |
|---|---|---|---|
| Duga-1 Radar Array | West OOB | `-68, 0` | 44 m steel lattice wall, dipole cages, red beacons |
| NW Transformer Grid | B1 | `-37.5, -26.0` | Two plinth banks of twin transformers, overhead gantries, HQ6 |
| Pump House | B1/B2 | `-35.5, -12.5` | L-shaped brick switchgear hall + tall chimney |
| West Alley (Dom A) | B2/C2 | `-25.5, -5.0` | Lane between Pump House and North Lab; Domination A |
| North West Lab | B2 | `-16.0, -19.0` | Single-storey lab (`4.4 m`), wall clock, HQ2 |
| North Loading Hall | A2/A3 | `-3.0, -31.0` | Northern substation bay flush to north outline |
| North Control (1F / 2F) | B3 | `0.0, -15.0` | 1F S&D A & HQ3; 2F (`y = 3.6`) overlook + East Drop Balcony (`8.5, -11.5`) |
| West Utility Shack & Sedan | C2 | `-20.5, -7.0` / `-13.7, -6.8` | Cover apron north of Main Road |
| Main Road & Mid Truck | C3 | `-2.3, -1.5` / `2.0, 1.2` | Domination B & HQ1 right beside Mid Box Truck |
| East Angled Cargo Truck | C4 | `21.5, 0.4` | Diagonal ZiL-131 canvas truck on Main Road |
| West Arch Hangar Yard | C1/D1 | `-35.0, 10.5` | Concrete twin-star bunker portal, twin fuel tanks (`-24.5, 5.7`), two UAZ jeeps |
| SW Spawn Bay | D1/E1 | `-35.0, 31.0` | Protected Team 0 & S&D Attacker spawn behind SW blast wall |
| South Shower / Locker Hall | C2/D2 | `-15.0, 13.5` | Tiled hall (`4.4 m`), covered west porch, HQ4 |
| Central Courtyard Alcove | C3 | `1.0, 7.0` | Open recess north of South Hall with concrete vent box |
| South Central 1F Hallway | D3 | `-2.2, 18.0` | Green wainscot, glowing `ВЫХОД` signs, lockers, `ОСВЕЖАТЬ` drink machine, poster |
| South East Office (1F / 2F) | C3/D3 | `10.5, 11.5` | 1F S&D B & HQ5; 2F (`y = 3.6`) venetian-blinded office + West & East snow roof terraces (`4.2, 8.5` / `17.7, 17.5`) |
| Boiler Shed | D2/D3 | `-15.0, 29.0` | Brick generator shed + west fuel tank, HQ8 |
| East Alley & Elevated Hillside | B3/B4 | `10.5, -17.5` / `19.2, -17.5` | Concrete retaining wall + wide snow ramps climbing to `y = 1.0 m` NE woods |
| NE Guard Compound | A4 | `23.7, -37.2` | Northern shelter on elevated `y = 1.0 m` hillside overlooking East Woods |
| Pripyat Monument & Dom C | B4/C4 | `24.0, -4.5` / `28.0, -13.5` | Cantilevered T-shaped `"ПРИПЯТЬ"` monument with star by road; Dom C & HQ7 on hillside (`y = 1.0 m`) |
| East Woods Guardhouse | B4/C4 | `36.1, -8.4` | Brick electrical booth flush against hillside south edge near East Gate |
| East Checkpoint Gate | C5 | `46.5, 0.0` | Gatehouse, striped barrier, Team 1 spawn spur |

## Key distances

- **Team 0 (SW Spawn Bay) to Team 1 (East Woods / Gate)**: minimum cross-team spawn separation is
  `77.7 m` (up to `~96 m` corner-to-corner).
- **Domination balance**:
  - `A (-25.5, -5.0)`: `29.1 m` from nearest Team 0 spawn vs. `61.9 m` from Team 1.
  - `B (2.0, 1.2)`: `42.2 m` from nearest Team 0 spawn vs. `38.7 m` from Team 1 (`8.3%` spread).
  - `C (28.0, -12.0)`: `10.1 m` from nearest Team 1 spawn vs. `71.0 m` from Team 0.
- **S&D distances from Attackers (SW Spawn Bay)**:
  - Site `A (0.0, -15.0)` (North Control 1F): minimum `52.3 m`.
  - Site `B (10.5, 11.5)` (South Office 1F): minimum `44.7 m`.

## Sightlines

- **North Control 2F ↔ South Office 2F**: unobstructed window-to-window sniper/AR lane straight
  across Mid (`(-1.0, 5.2, -6.5)` ↔ `(8.5, 5.2, 6.2)`).
- **Both 2F overlooks → Domination B**: both North Control 2F (`(1.2, 5.2, -6.5)`) and South Office
  2F (`(8.0, 5.2, 5.75)`) watch Domination B (`(2.0, 1.6, 1.2)`) directly beside the Mid Box Truck.
- **South Office 2F → East Woods Hillside & Dom C**: upper east/north windows (`(15.2, 5.2, 8.5)`
  and `(13.5, 5.2, 6.0)`) watch over the cantilevered Pripyat monument onto the elevated East Woods
  hillside (`(28.0, 2.6, -13.5)`), while the snow-covered East Annex Lower Roof Terrace
  (`(17.7, 5.2, 16.0)`) watches the SE road and pine grove.
- **Spawn protection**: Team 0 (`(-35, 31)`) and Team 1 (`(48, 0)`) have zero direct line of sight
  (broken by the South Building, Mid Trucks, and East Woods).

## Spawns and objectives

- **Team 0 (10 spawns)**: SW Spawn Bay & SW Hangar Corner (`x ∈ [-45.0, -31.0], z ∈ [20.5, 35.5]`).
- **Team 1 (10 spawns)**: East Checkpoint Gate & NE Woods (`x ∈ [30.0, 49.5], z ∈ [-33.0, 2.0]`).
- **FFA (18 spawns)**: distributed across every sector including both second-floor overlooks.
- **Domination**: `A` in West Alley beside North Lab, `B` by the Mid Box Truck, `C` in East Woods
  beside the Pripyat monument.
- **Search & Destroy**: 8 Attackers in SW Spawn Bay, 8 Defenders in East Woods / East Gate; `A` in
  North Control 1F, `B` in South Office 1F.
- **Headquarters**: 8 points (`hq1..hq8`) covering Mid Truck, North Lab, North Control, South
  Shower Hall, South Office, NW Transformers, East Woods, and Boiler Shed.

## What is approximate

- **Playable outline simplification**: the 34-vertex outline follows the BO1 Prima overhead's white
  border snapped to even pixels (`0.5 m` grid) so perimeter clips align cleanly with zero jagged
  steps or narrow trap pockets.
- **West Arch Hangar**: the barrel-vaulted concrete hangar sits on the west perimeter with angled
  sloped twin-star buttresses and a 3 m recessed ribbed concrete vault tunnel inside the playable
  boundary, while its massive snow-covered barrel vault continues outside the west fence.
- **Heights**: verified against the bird's-eye, loading screen, and 21 Xbox 360 walkthrough shots
  (`1.0 m` raised East Woods & NE Spawn hillside, `3.6 m` upper floors and walkable lower roof
  terraces, `7.4 / 7.2 m` two-storey roofs, `4.4 m` industrial halls, `3.6 m` utility sheds,
  `44 m` Duga-1 array).
- **RC-XD tunnels**: represented visually by the east-fence concrete drainage pipe headwall (the
  game has no RC-XD crawl tunnels).
- **Vehicles**: angled vehicles (East ZiL-131 truck, SW UAZ jeep 2, East Alley UAZ van) render
  rotated and collide via interior axis-aligned bounding boxes.
