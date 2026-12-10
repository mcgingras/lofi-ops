# Radiation (Black Ops, 2010): layout reference

What `src/shared/maps/radiation.ts` is built from. Coordinates are in world metres: `+x` east,
`+z` south (north is up on the BO1 overhead and minimap), `+y` up. Yaw `0` faces north (`-z`).
The origin `(0, 0)` sits dead centre on the iconic central **Blast Doors** (overhead pixel
`(256, 288)`).

## Sources

- Call of Duty Wiki, Radiation (`mp_radiation`, Vorkuta Prison uranium processing plant, Soviet
  Union, 1963): https://callofduty.fandom.com/wiki/Radiation. Facts used: Black Ops vs. Spetsnaz;
  central steel blast doors over an underground bunker/tunnel with three entrances; two opposing
  control switches (one in the north factory control room, one on the raised walkway between the
  two giant reaction tanks); Domination B and S&D A tied to the central blast doors / bunker;
  ore conveyor belt near the Spetsnaz side; green nuclear waste vat inside the central/north
  factory; two factory wall clocks (upstairs and downstairs) in the SE building next to the truck.
- BO1 colour overhead with A1..E5 grid (Prima-guide style, 512 px): `Map Radiation BO.png`.
- BO1 minimap (512 px): `Radiation MiniMap BO.png` (used to cross-check wall breaks and the
  dotted three-entrance underground tunnel routes).
- BO1 aerial screenshot: `Bird's Eye View Radiation BO.jpg` (rotated 180 degrees relative to the
  overhead: north factory roof skylight at bottom, two giant orange reaction tanks at top, west
  corrugated hangars on right, east silos and SE yard on left).
- BO1 loading screen: `Bare Load Screen Radiation BO.jpg` (looking east across C2–C3–C4: north
  Main Factory & Control Room windows on left, central yellow/black hazard Blast Doors dead centre,
  corrugated shed in foreground right, two giant orange reaction tanks with yellow front pipeline
  on right, Building "4" ahead left of centre, and the colossal bucket-wheel excavator in the
  eastern quarry backdrop).

None of these Activision images are freely licensed, so none were copied into the repo.

## Scale

On the 512 px colour overhead (`Map Radiation BO.png`), the central square Blast Doors frame
measures `28 × 28 px` (`x = 242..270`, `y = 274..302`). At `RADIATION_SCALE = 0.25 m/px` (4 px/m),
converted via `px(x) = (x - 256) * 0.25` and `pz(y) = (y - 288) * 0.25`:

- Playable outline span: `422 × 316 px` = **`105.5 × 79.0 m`** (`x = -52.5 .. +53.0`, `z = -50.0 .. +29.0`).
- Central Blast Doors deck (`C3`): `28 × 28 px` = **`7.0 × 7.0 m`**, centred at `(0, 0)`.
- Main Factory & Control Building (`B2–B3`): `182 × 144 px` = **`45.5 × 36.0 m`** (`x = -26.5 .. +19.0`, `z = -50.0 .. -14.0`).
- Two Giant Reaction Tanks (`D3`): two `11.0 × 7.0 m` lattice frames (`x = -14.0 .. -3.0` and `x = +3.0 .. +14.0`) flanking a `6.0 m` wide central switch lane (`x = -3.0 .. +3.0`).
- West Corrugated Warehouse (`C2`): `42 × 50 px` = **`10.5 × 12.5 m`**.
- Building "4" (`C3`): `26 × 24 px` = **`6.5 × 6.0 m`**.
- SE Two-Storey Warehouse (`D4`): `52 × 46 px` = **`13.0 × 11.5 m`**.
- Underground Conveyor Tunnel (`y = -2.6 m`): ceiling slab bottom at `y = -0.25 m`, giving `2.35 m` clear headroom throughout, with `6.0 m` ramps (`2.31:1` slope, `3.0–4.0 m` wide) at all three entrances.

## Layout in words

An industrial east–west uranium processing plant anchored by three stacked central lanes: the huge
**Main Factory & Control Room** in the north (`B2–B3`), the open **Blast Door Courtyard** and its
**Underground Conveyor Tunnel** through the middle (`C2–C4`), and the **Two Giant Reaction Tanks**
with the **South Switch Walkway** along the south (`D3`).

- **Central Blast Doors & Underground Tunnel (`C2–C4`).** The `7 × 7 m` riveted steel Blast Doors
  with a yellow-and-black hazard frame sit flush at `(0, 0, 0)` directly over an `11 × 7 m`
  underground bunker (`y = -2.6 m`). Three wide ramp chutes descend into the tunnel: NW-West
  (`C2`, north of the West Warehouse), SW-West (`C2`, between the West Warehouse and the
  Center-West Shed), and East (`C4`, opening into the east courtyard).
- **Main Factory & Second-Floor Control Room (`B2–B3`).** A towering concrete hall with an open
  roof skylight streaming daylight onto six horizontal uranium vats and a glowing green waste
  containment tank. Two wide interior staircases climb to a 360-degree steel catwalk (`y = 3.6 m`)
  wrapping the hall and opening into the south **Control Room**, whose panoramic south windows
  (sill `y = 4.45 m`) and North Blast Door Switch overlook the entire central courtyard.
- **Two Giant Reaction Tanks & South Switch Walkway (`D3`).** Two `14.5 m` tall green-steel
  lattice cages housing rusted orange pressure tanks with the signature yellow horizontal pipeline
  along their front walls. Between them sits the raised **South Switch Walkway** (`y = 1.6 m`)
  reached by stairs from both the courtyard and the `4 m` rear southern flank passage.
- **West Half (`B1–D2`).** Team 0 (Black Ops) spawns in the asphalt West Yard (`B1–D1`) behind a
  parked Soviet cargo truck, crates, and sandbag lines. Lanes push north past the NW Guard Shed
  into the Main Factory, middle through the **West Corrugated Warehouse** (`C2`) and **Center-West
  Shed** (`C3`), and south through the **SW Workshop** (`D2`) and D1 Guard Hut.
- **East Half (`B4–D5`).** **Building "4"** (`C3`) watches the Blast Doors from the northeast; the
  **NE Silo Pump House** (`B4`) sits beneath four colossal out-of-bounds cooling silos; the **East
  Conveyor Belt & Ore Crusher Catwalk** (`C5`, `y = 3.4 m`) rises along the east wall with dual
  ramps and a drop-off gap overlooking `C4`; the **Mid-East Pump Shed** (`C4/D4`) connects via an
  overhead steel bridge (`y = 3.6 m`) to the **SE Two-Storey Warehouse** (`D4`, featuring the two
  Soviet wall clocks); and Team 1 (Spetsnaz) spawns in the **SE Yard** (`D5`) beside the white
  storage tank and parked truck.

## Callouts (centres in metres)

| Callout | Grid | World (x, z) | Level (y) | Notes |
|---|---|---|---|---|
| West Spawn Yard | B1–D1 | `-47, -8` | `0` | Team 0 (Black Ops) spawn, parked truck, crates |
| Domination A Courtyard | C1/C2 | `-38, -4` | `0` | Open yard between West Spawn & West Warehouse |
| NW Guard Shed | B1/B2 | `-35, -22` | `0` | Enterable guard office north of West Warehouse |
| West Warehouse | C2 | `-27.5, +2.5` | `0` | Corrugated hall with 4 doors & west canopy |
| SW Workshop / Shack | D2 | `-33, +16.5` | `0` | Corrugated workshop & D1 guard hut |
| Main Factory Vat Hall | B2–B3 | `-6, -36` | `0` | Open skylight, 6 uranium vats, green waste vat, S&D B at `(+8, -32)` |
| Factory Catwalk | B2–B3 | `-24.5, -34` / `+13.5, -34` | `3.6` | 360-degree interior catwalk with drop-off gaps |
| Control Room | B3/C3 | `0, -17.5` | `3.6` | North Blast Door switch & south firing windows |
| Central Blast Doors | C3 | `0, 0` | `0` | `7 × 7 m` hazard-framed steel deck; Domination B |
| Underground Bunker | C3 | `0, 0` | `-2.6` | Directly beneath Blast Doors; S&D A, conveyor prop |
| NW-West Tunnel Ramp | C2 | `-18.5, -7` | `-2.6..0` | Wide 3 m ramp north of West Warehouse |
| SW-West Tunnel Ramp | C2 | `-18, +5.5` | `-2.6..0` | Wide 3 m ramp between Warehouse & C3 Shed |
| East Tunnel Ramp | C4 | `+23, +1` | `-2.6..0` | Wide 4 m ramp emerging into C4 yard |
| Center-West Shed | C3 | `-10.5, +6.75` | `0` | Corrugated shed SW of Blast Doors (loading screen) |
| Building "4" | C3 | `+11.25, -4.5` | `0` | Office NE of Blast Doors with stenciled "4" & west window |
| Giant Reaction Tanks | D3 | `-8.5, +18.5` / `+8.5, +18.5` | `0` | Twin 14.5 m orange tanks & yellow front pipes |
| South Switch Walkway | D3 | `0, +18.2` | `1.6` | Raised platform & South Blast Door switch |
| NE Silo Pump House | B4 | `+28, -19.25` | `0` | White transformer house beneath 4 giant silos |
| Conveyor & Ore Crusher | C5 | `+39.5, -4` | `3.4` | Elevated catwalk, south conveyor ramp, west stair |
| Mid-East Pump Shed | C4/D4 | `+22.25, +10.75` | `0` / `3.6` | Ground room & walkable roof bridged to SE Warehouse |
| SE Two-Storey Warehouse | D4 | `+27, +23` | `0` / `3.6` | Brick office, interior stair, 2 wall clocks |
| East / SE Spawn Yard | D5 | `+45, +21` | `0` | Team 1 (Spetsnaz) spawn, white tank, truck, Dom C at `(+35, +11.5)` |

## Key distances

- West Spawn Yard (`team0`) to SE Spawn Yard (`team1`): minimum straight-line separation **`81.3 m`** (maximum ~`112 m`).
- Domination `B` (`0, 0, 0`): **`44.1 m`** from nearest Team 0 spawn and **`41.8 m`** from nearest Team 1 spawn (`5.2%` difference, within 15%).
- Domination `A` (`-38, 0, -4`) sits on the Team 0 side; Domination `C` (`+35, 0, +11.5`) sits on the Team 1 side.
- Search & Destroy sites from nearest attacker spawn (`team0`): Site `A` (Underground Bunker `0, -2.6, 0`) is **`47.2 m`**; Site `B` (Main Factory Hall `+8, 0, -32`) is **`54.6 m`**.

## Sightlines

- **Control Room south windows (`y = 3.6 + 1.6`) -> Central Blast Doors (`0, 0.5, 0`)**: clear elevated overlook across the entire central courtyard.
- **South Switch Walkway (`y = 1.6 + 1.6`) -> Central Blast Doors (`0, 0.5, 0`)**: clear counter-snipe lane looking north from between the two giant tanks.
- **Building "4" west window (`+9, 1.6, -4.5`) -> Central Blast Doors (`0, 0.5, 0`)**: close-range crossfire over B.
- **Underground Tunnel (`-12.5, -1.0, 0`) -> (`+18, -1.0, 0`)**: open end-to-end underground corridor directly beneath the Blast Doors.
- **Spawn protection**: Team 0 (`-48, 1.6, -15`) and Team 1 (`+48, 1.6, +22`) have no direct spawn-to-spawn sightline.

## What is approximate

- The **Blast Doors** are modelled in their closed, traversable deck state (`y = 0`) with the full three-entrance underground tunnel continuously accessible below (`y = -2.6`), since dynamic animated moving-door kill triggers are outside the static brush collision model.
- The **Conveyor Belt** is a walkable ramp (`k.stairs`) climbing to the Ore Crusher Catwalk (`y = 3.4`), and the **Ore Crusher Hopper** and **Green Nuclear Waste Vat** are solid/sealed so neither players nor bots can fall into an inescapable trap.
- The out-of-bounds **Bucket-Wheel Excavator**, four NE cooling silos, twin NW water towers, smokestacks, west hangars, and south substation are static scenery brushes/cylinders (`collide: false`).
