# Radiation (Black Ops, 2010): layout reference

What `src/shared/maps/radiation.ts` is built from. Coordinates are in world metres: `+x` east,
`+z` south (north is up on the BO1 overhead and minimap), `+y` up. Yaw `0` faces north (`-z`).
The origin `(0, 0)` sits dead centre on the iconic central **Blast Doors** (overhead pixel
`(256, 288)`).

## Sources

- Call of Duty Wiki, Radiation (`mp_radiation`, Vorkuta Prison uranium processing plant, Soviet
  Union, 1963): https://callofduty.fandom.com/wiki/Radiation. Facts used: Black Ops vs. Spetsnaz;
  central steel blast doors over an underground bunker/tunnel with three entrances; two opposing
  control switches (one in the north factory control room, one on the raised balcony between the
  two giant reaction tanks); Domination B and S&D A tied to the central blast doors / bunker;
  ore conveyor belt near the Spetsnaz side; green nuclear waste vat inside the central/north
  factory; two factory wall clocks (upstairs and downstairs) in the SE building next to the truck.
- BO1 colour overhead with A1..E5 grid (Prima-guide style, 512 px): `Map Radiation BO.png`.
- BO1 minimap (512 px): `Radiation MiniMap BO.png` (used to cross-check wall breaks and the
  dotted three-entrance underground tunnel routes).
- BO1 aerial screenshot: `Bird's Eye View Radiation BO.jpg` (rotated 180 degrees relative to the
  overhead: north factory roof skylight monitors at bottom, two giant orange reaction tanks at top,
  west corrugated hangars on right, east silos and SE yard on left).
- BO1 loading screen: `Bare Load Screen Radiation BO.jpg` (looking east across C2–C3–C4: north
  Main Factory & Control Room windows on left, central yellow/black hazard Blast Doors dead centre,
  corrugated shed in foreground right, two giant orange reaction tanks with yellow front pipeline
  on right, Building "4" ahead left of centre, and the colossal bucket-wheel excavator in the
  eastern quarry backdrop).
- 19 BO1 Xbox 360 in-game walkthrough screenshots (`Call of Duty: Black Ops Map Walkthrough -
  Radiation`): used to refine terrain elevation tiers (SE full-width entrance stairs + circular
  Soviet emblem facade; West retaining wall + yellow bollards & yellow-railed stairs onto elevated
  SW terrace), Main Factory 1F large horizontal cylindrical grey uranium vats, 2F red tubular
  catwalk railings & angled clerestory skylight roof monitors, South Switch Balcony corrugated
  hazard-trimmed parapet, yellow railings, console & hazard-striped riser stairs, Olive Utility
  Shed with rooftop satellite dish east of the Blast Doors, Underground Bunker steel floor grates,
  overhead I-beams & red `"СТОП!"` signs, Mid-East Pump Shed twin tanks, yellow ground pipes &
  rooftop safety railings, roofed Ore Crusher high-bay gallery, sawtooth warehouse/workshop roofs,
  bold `"4"` on Building 4, and the `"ШАХТА ВОРКУТА"` perimeter gate with red wall chevrons.

None of these Activision images are freely licensed, so none were copied into the repo.

## Scale & Elevation Tiers

On the 512 px colour overhead (`Map Radiation BO.png`), the central square Blast Doors frame
measures `28 × 28 px` (`x = 242..270`, `y = 274..302`). At `RADIATION_SCALE = 0.25 m/px` (4 px/m),
converted via `px(x) = (x - 256) * 0.25` and `pz(y) = (y - 288) * 0.25`:

- Playable outline span: `422 × 316 px` = **`105.5 × 79.0 m`** (`x = -52.5 .. +53.0`, `z = -50.0 .. +29.0`).
- **Elevation tiers (`RADIATION_LEVELS`)**:
  - `tunnel = -2.6 m`: Underground Conveyor Bunker & three-ramp tunnel (`2.35 m` clear headroom below `y = -0.25 m` ceiling slab).
  - `ground = 0.0 m`: Main Central Courtyard, West Spawn Yard, NE Silo Yard & SE Spetsnaz Spawn Plaza.
  - `swTerrace = +0.85 m`: Elevated SW Concrete Terrace (`x = -52.5..-22.0, z = 11.5..22.5`) reached by 3 yellow-railed concrete staircases from the West Yard and C2/C3 lane.
  - `seTerrace = +0.9 m`: Elevated SE Warehouse Entrance Terrace (`x = 20.5..36.8, z = 17.5..29.0`) climbed from the SE Spawn Plaza via `9.8 m` full-width concrete stairs with center & side pipe handrails, plus north stairs toward Dom C.
  - `switchDeck = +2.2 m`: Elevated South Switch Balcony between the Twin Giant Reaction Tanks (`x = -3.0..+3.0, z = 15.2..19.6`), climbed via yellow-railed stairs with yellow-and-black striped risers from both the rear lane and central courtyard.
  - `conveyor = +3.4 m`: Roofed East Ore Crusher & Conveyor High-Bay Catwalk (`C5`).
  - `upper = +3.6 m`: Main Factory 2F open-grate catwalk & Control Room, Mid-East Pump Shed walkable roof, overhead steel bridge, and SE Two-Storey Warehouse upper floor.
- Central Blast Doors deck (`C3`): `28 × 28 px` = **`7.0 × 7.0 m`**, centred at `(0, 0)`.
- Main Factory & Control Building (`B2–B3`): `182 × 144 px` = **`45.5 × 36.0 m`** (`x = -26.5 .. +19.0`, `z = -50.0 .. -14.0`).
- Two Giant Reaction Tanks (`D3`): two `11.0 × 7.0 m` lattice frames (`x = -14.0 .. -3.0` and `x = +3.0 .. +14.0`) flanking the `6.0 m` central switch balcony.
- West Corrugated Warehouse (`C2`): `42 × 50 px` = **`10.5 × 12.5 m`** (3-bay sawtooth clerestory roof).
- Building "4" (`C3`): `26 × 24 px` = **`6.5 × 6.0 m`**.
- Olive Utility Shed (`C3/C4`): **`6.5 × 5.0 m`** (`x = +8.5 .. +15.0`, `z = +3.2 .. +8.2`), flat roof with rooftop HVAC & satellite dish.
- SE Two-Storey Warehouse (`D4`): `52 × 46 px` = **`13.0 × 11.5 m`** (`1F y = 0.9 m`, `2F y = 3.6 m`, roof `y = 7.0 m`).

## Layout in words

An industrial east–west uranium processing plant anchored by three stacked central lanes: the huge
**Main Factory & Control Room** in the north (`B2–B3`), the open **Blast Door Courtyard** and its
**Underground Conveyor Tunnel** through the middle (`C2–C4`), and the **Two Giant Reaction Tanks**
with the **South Switch Balcony** along the south (`D3`).

- **Central Blast Doors & Underground Bunker (`C2–C4`).** The `7 × 7 m` riveted steel Blast Doors
  with yellow-and-black hazard curbing and low angled side blast-door guard rims sit flush at
  `(0, 0, 0)` directly over an `11 × 7 m` underground bunker (`y = -2.6 m`). Three wide ramp chutes
  with yellow safety railings descend into the tunnel: NW-West (`C2`), SW-West (`C2`), and East
  (`C4`). Inside, the bunker features steel floor grates, overhead steel ceiling I-beams & grate
  framing, wire-mesh cage trim, warm dim amber lamps, and red `"СТОП!"` warning signs.
- **Main Factory & Second-Floor Control Room (`B2–B3`).** A towering concrete hall fully roofed
  with three angled clerestory skylight roof monitors and lower south ribbed skylight canopies.
  Ground floor holds two rows of 3 large horizontal cylindrical grey uranium storage vats on flush
  concrete saddle cradles, overhead steam pipes, drainage grates, hazard-trimmed doorway headers,
  and a glowing green waste containment tank. Two wide interior staircases climb to a 360-degree
  open-grate metal catwalk (`y = 3.6 m`) lined with **red tubular safety railings** (`rd_railRed`)
  opening into the south **Control Room**, whose panoramic south windows and North Blast Door Switch
  overlook the entire central courtyard.
- **Two Giant Reaction Tanks & South Switch Balcony (`D3`).** Two `14.5 m` tall green-steel
  lattice cages housing rusted orange ringed pressure tanks with the signature yellow horizontal
  pipeline along their front walls. Between them sits the elevated **South Switch Balcony**
  (`y = 2.2 m`) fronted by a corrugated steel parapet with black-and-yellow hazard top trim,
  yellow tubular safety railings, and the waist-high Blast-Door Switch Console, approached by
  yellow-railed concrete stairs with yellow-and-black striped risers from both the courtyard and
  the south flank lane.
- **West Half (`B1–D2`).** Team 0 (Black Ops) spawns in the asphalt West Yard (`B1–D1`, `y = 0`)
  behind a parked Soviet cargo truck with leaning spare tires, crates, sandbag lines, and the
  double steel perimeter gate topped by the **`"ШАХТА ВОРКУТА"`** gantry sign and red directional
  wall chevrons. Yellow safety bollards line the concrete retaining wall climbing via yellow-railed
  stairs onto the **Elevated SW Concrete Terrace (`y = 0.85 m`)**, home to the sawtooth-roofed
  **SW Workshop** (`D2`) and D1 Guard Hut. North/mid lanes push past the NW Guard Shed, sawtooth-roofed
  **West Corrugated Warehouse** (`C2`), and **Center-West Shed** (`C3`).
- **East Half (`B4–D5`).** **Building "4"** (`C3`, bold black `"4"` facing the Blast Doors) and the
  **Olive Flat-Roofed Utility Shed** (`C3/C4`, orange warning placards, rooftop HVAC & satellite
  dish) guard the east side of mid; the **NE Silo Pump House** (`B4`) sits beneath four colossal
  out-of-bounds cooling silos; the roofed **East Conveyor Belt & Ore Crusher High-Bay Gallery**
  (`C5`, `y = 3.4 m`) rises along the east wall with steel trusses, crusher drum, dual ramps, and
  west drop-off gap; the **Mid-East Pump Shed** (`C4/D4`) pairs twin vertical tanks, yellow ground
  pipes, and rooftop safety railings on a walkable roof (`y = 3.6 m`) bridged to the **SE Two-Storey
  Warehouse** (`D4`, institutional two-tone interior, two Soviet wall clocks, circular Soviet relief
  emblem & rooftop safety railings on the east facade); and Team 1 (Spetsnaz) spawns in the **SE
  Spawn Plaza** (`D5`, `y = 0`) climbing `9.8 m` full-width concrete stairs with center & side pipe
  handrails up onto the **SE Warehouse Entrance Terrace** (`y = 0.9 m`).

## Callouts (centres in metres)

| Callout | Grid | World (x, z) | Level (y) | Notes |
|---|---|---|---|---|
| West Spawn Yard | B1–D1 | `-47, -8` | `0` | Team 0 spawn, cargo truck, `"ШАХТА ВОРКУТА"` gate, yellow bollards |
| Domination A Courtyard | C1/C2 | `-38, -4` | `0` | Open yard between West Spawn & West Warehouse |
| NW Guard Shed | B1/B2 | `-35, -22` | `0` | Enterable guard office north of West Warehouse |
| West Warehouse | C2 | `-27.5, +2.5` | `0` | Sawtooth-roofed corrugated hall with 4 doors & west canopy |
| Elevated SW Terrace & Workshop | D1–D2 | `-33, +16.5` | `0.85` | Concrete retaining terrace, 3 yellow-railed stairs, sawtooth workshop & D1 hut |
| Main Factory Vat Hall | B2–B3 | `-6, -36` | `0` | Clerestory skylight roof monitors, 6 horizontal grey uranium vats, waste vat, S&D B at `(+8, -32)` |
| Factory Catwalk | B2–B3 | `-24.5, -34` / `+13.5, -34` | `3.6` | 360-degree open-grate catwalk with red tubular railings & drop-off gaps |
| Control Room | B3/C3 | `0, -17.5` | `3.6` | North Blast Door switch & panoramic south windows |
| Central Blast Doors | C3 | `0, 0` | `0` | `7 × 7 m` hazard-framed steel deck & angled guard rims; Domination B |
| Underground Bunker | C3 | `0, 0` | `-2.6` | Beneath Blast Doors; floor grates, I-beams, `"СТОП!"` signs, S&D A |
| NW-West Tunnel Ramp | C2 | `-18.5, -7` | `-2.6..0` | Wide 3 m ramp north of West Warehouse |
| SW-West Tunnel Ramp | C2 | `-18, +5.5` | `-2.6..0` | Wide 3 m ramp between Warehouse & C3 Shed |
| East Tunnel Ramp | C4 | `+23, +1` | `-2.6..0` | Wide 4 m ramp emerging into C4 yard |
| Center-West Shed | C3 | `-10.5, +6.75` | `0` | Corrugated shed SW of Blast Doors (loading screen) |
| Building "4" | C3 | `+11.25, -4.5` | `0` | Office NE of Blast Doors with huge bold black `"4"` & west window |
| Olive Utility Shed | C3/C4 | `+11.75, +5.7` | `0` | Olive flat-roofed utility building with rooftop satellite dish & orange signs |
| Giant Reaction Tanks | D3 | `-8.5, +18.5` / `+8.5, +18.5` | `0` | Twin 14.5 m orange ringed tanks & yellow front pipes |
| South Switch Balcony | D3 | `-0.8, +17.5` | `2.2` | Corrugated hazard parapet, yellow railings, switch console, hazard-riser stairs |
| NE Silo Pump House | B4 | `+28, -19.25` | `0` | White transformer house beneath 4 giant silos |
| Conveyor & Ore Crusher | C5 | `+39.5, -4` | `3.4` | Roofed high-bay catwalk, crusher drum, south conveyor ramp, west stair |
| Mid-East Pump Shed | C4/D4 | `+22.25, +10.75` | `0` / `3.6` | Twin east tanks, yellow ground pipes, rooftop safety railings bridged to SE Warehouse |
| SE Warehouse Terrace & Office | D4 | `+27, +23` | `0.9` / `3.6` | Full-width entrance stairs, Soviet emblem facade, two-tone interior, 2 wall clocks |
| East / SE Spawn Plaza | D5 | `+46, +20` | `0` | Team 1 (Spetsnaz) spawn, white tank, truck, Dom C at `(+35, +11.5)` |

## Key distances

- West Spawn Yard (`team0`) to SE Spawn Plaza (`team1`): minimum straight-line separation **`81.1 m`** (maximum **`111.8 m`**).
- Domination `B` (`0, 0, 0`): **`42.5 m`** from nearest Team 0 spawn and **`41.8 m`** from nearest Team 1 spawn (`1.7%` difference, well within 15%).
- Domination `A` (`-38, 0, -4`) sits on the Team 0 side; Domination `C` (`+35, 0, +11.5`) sits on the Team 1 side.
- Search & Destroy sites from nearest attacker spawn (`team0`): Site `A` (Underground Bunker `0, -2.6, 0`) is **`47.2 m`**; Site `B` (Main Factory Hall `+8, 0, -32`) is **`54.6 m`**.

## Sightlines

- **Control Room south windows (`y = 3.6 + 1.6`) -> Central Blast Doors (`0, 0.5, 0`)**: clear elevated overlook across the entire central courtyard.
- **South Switch Balcony (`-0.8, 2.2 + 1.6, 17.0`) -> Central Blast Doors (`0, 0.5, 0`)**: clear counter-snipe overlook over the dipped corrugated hazard parapet between the two giant tanks.
- **Building "4" west window (`+9, 1.6, -4.5`) & Olive Utility Shed (`+9, 1.6, +5.7`) -> Central Blast Doors (`0, 0.5, 0`)**: close-range east crossfire over B.
- **Underground Tunnel (`-12.5, -1.0, 0`) -> (`+18, -1.0, 0`)**: open end-to-end underground corridor directly beneath the Blast Doors.
- **Spawn protection**: Team 0 (`-48, 1.6, -15`) and Team 1 (`+48, 1.6, +20`) have no direct spawn-to-spawn sightline.

## What is approximate

- The **Blast Doors** are modelled in their closed, traversable deck state (`y = 0`) with low angled side guard rims and the full three-entrance underground bunker continuously accessible below (`y = -2.6`), since dynamic animated moving-door kill triggers are outside the static brush collision model.
- The **Conveyor Belt** is a walkable ramp (`k.stairs`) climbing to the roofed Ore Crusher High-Bay Catwalk (`y = 3.4`), and the **Ore Crusher Hopper** and **Green Nuclear Waste Vat** are solid/sealed so neither players nor bots can fall into an inescapable trap.
- The out-of-bounds **Bagger-288 Bucket-Wheel Excavator**, four NE cooling silos, twin NW water towers, smokestacks, west hangars, and south substation are static scenery brushes/cylinders (`collide: false`).
