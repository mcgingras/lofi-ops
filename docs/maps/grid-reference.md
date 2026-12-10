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
  looking north — concrete arched Soviet hangar portal with twin red stars on the left, two green
  UAZ-469 jeeps in the foreground, twin horizontal white fuel tanks on the right, the L-shaped
  brick Pump House with exhaust chimney ahead, the NW transformer gantries behind it, and the
  towering Duga-1 lattice wall with dipole cages and red aviation beacons along the western sky.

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
  sweeping into the **NW Transformer Compound** (two concrete-plinth banks of high-voltage olive
  transformers with porcelain bushings and overhead steel gantries). South of the transformers sits
  the L-shaped brick **Pump House** with its exhaust chimney. Along the southwest perimeter stands
  the concrete **Arch Hangar** portal (twin red stars) fronting the **SW Hangar Yard** (two UAZ-469
  jeeps, twin horizontal white fuel tanks on a concrete cradle) and the walled **SW Spawn Bay**
  (team 0 spawn).
- **North Center (North Control Complex).** Three connected wings: the single-storey dark-roofed
  **West Science Lab** (Domination A right outside its west alley; analog wall clock inside), the
  **North Loading / Substation Hall** along the northern perimeter, and the raised **Two-Storey
  Control Overlook** on the east (`upper = 3.6 m`, `roof = 7.4 m`). Its interior stairs climb to a
  second-floor radar screen room with wide panoramic windows facing south over Mid Truck, west over
  the Substation, and east onto an exterior grated **Drop Balcony** overlooking the East Alley. A
  small **Utility Shack** and parked grey Soviet sedan provide cover between the Lab and Main Road.
- **Center (Main Road & Mid Trucks).** The snow-rutted east–west road runs straight between the
  North and South complexes. The iconic **Mid Box Truck** sits at `x = -5.4 .. +0.8` right beside
  **Domination B** (`2.0, 1.2`), while the angled **East ZiL-131 Cargo Truck** (`21.5, 0.4`) blocks
  long road sightlines into the East Gate.
- **South Center (South Complex & Boiler Shed).** Three connected wings plus an eastern annex: the
  dark-roofed **West Shower & Locker Hall** (tiled interior, covered west entrance porch), the
  recessed **North Courtyard Alcove** with its square concrete air-vent block, the **Central South
  Hall** (featuring the Soviet nuclear-drop aerodynamics poster on the south wall), and the raised
  **Two-Storey East Office Overlook** (`upper = 3.6 m`, `roof = 7.2 m`) whose north windows stare
  straight across Mid into North Control 2F and whose west balcony drops into the Alcove. Behind
  the West Shower Hall sits the **South-Central Yard** with the brick **Boiler Shed** and fuel tank.
- **East (East Alley, Wooded Sniper Field, Pripyat Monument, East Gate).** A concrete retaining
  wall with three wide openings (and an angled white UAZ van in the middle break) separates North
  Control from the **East Woods**: snowy pines, low snow-capped rocks, the **NE Guard Shelter**,
  the **Pripyat Stone Monument** (`"ПРИПЯТЬ"`, Domination C), the brick **East Woods Guardhouse**,
  an east-fence RC-XD pipe headwall, and the **East Checkpoint Gate** spur with its booth and
  barrier arm (team 1 spawn).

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
| South Central Hall | D3 | `-2.2, 18.0` | Nuclear-drop poster on south interior wall |
| South East Office (1F / 2F) | C3/D3 | `10.5, 11.5` | 1F S&D B & HQ5; 2F (`y = 3.6`) overlook + West Drop Balcony (`4.5, 8.5`) |
| Boiler Shed | D2/D3 | `-15.0, 29.0` | Brick generator shed + west fuel tank, HQ8 |
| East Alley & White Van | B3/B4 | `10.5, -17.5` / `16.4, -17.5` | Concrete retaining wall with three wide breaks |
| NE Guard Compound | A4 | `23.7, -37.2` | Northern shelter overlooking East Woods |
| Pripyat Monument (Dom C) | B4 | `23.8, -8.7` / `28.0, -12.0` | `"ПРИПЯТЬ"` stone plinth; Domination C & HQ7 beside it |
| East Woods Guardhouse | B4/C4 | `36.0, -7.8` | Brick electrical booth near East Gate junction |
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
- **South Office 2F → East Woods & Pripyat Monument**: upper east windows (`(14.5, 5.2, 8.5)`)
  watch the angled cargo truck and eastern pine grove (`(28.0, 1.6, -8.0)`).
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
- **West Arch Hangar**: the barrel-vaulted concrete hangar sits flush on the west perimeter as an
  armored twin-star blast portal with its snow-covered arched vault rendered immediately outside
  the boundary (matching `Map_Grid_BO.png`'s west border line).
- **Heights**: inferred from the bird's-eye and loading screen (`3.6 m` upper floors, `7.4 / 7.2 m`
  two-storey roofs, `4.4 m` industrial halls, `3.6 m` utility sheds, `44 m` Duga-1 array).
- **RC-XD tunnels**: represented visually by the east-fence concrete drainage pipe headwall (the
  game has no RC-XD crawl tunnels).
- **Vehicles**: angled vehicles (East ZiL-131 truck, SW UAZ jeep 2, East Alley UAZ van) render
  rotated and collide via interior axis-aligned bounding boxes.
