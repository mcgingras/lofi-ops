# Crisis (Black Ops, 2010): layout reference

What `src/shared/maps/crisis.ts` is built from. Coordinates are our metres: +x east, +z south
(north is up on the BO1 overhead and minimap), y up. Overhead pixels convert with `px(x)` and
`pz(y)` at `CRISIS_SCALE = 0.26` m/px, origin at overhead pixel `(250, 256)`. Yaw 0 faces north
(`-z`).

## Sources

- Call of Duty Wiki, Crisis (`mp_crisis`): https://callofduty.fandom.com/wiki/Crisis.
  Facts used: hidden 1961 Cuban coastal missile facility (Op 40 vs. Tropas, Bay of Pigs /
  Operation 40 setting); beach landing craft at the Op 40 north spawn; intense indoor/outdoor
  battles centred on the main two-storey headquarters, the central coastal bunker/hilltop and the
  damaged rocket-head warehouse; inaccessible east nuclear warhead warehouse visible from the C4
  bunker room (Domination B and the open nuclear warhead); Dr. Richtofen bookshelf Easter egg in
  the small building on the west lane; walkable balcony around the tall brick chimney in E4; tiny
  island with a table and chair visible out at sea to the north.
- BO1 Prima-style colour overhead with A1..E5 grid (512 px): `Map_Crisis_BO.png`.
- BO1 minimap (512 px): `Crisis_minimap_BO.png`.
- BO1 aerial bird's-eye overview screenshot: `Overview_Crisis_BO.png` (showing the shallow north
  beach, coastal rock outcrops with palms, camo-netted B2 barracks, terracotta C2 Villa, D2/D3
  Main HQ with two roof holes, cylindrical water silo, East Hangar and brick Chimney).
- BO1 loading screen: `Bare_Load_Screen_Crisis_BO.jpg` (looking north-west up the south convoy
  dirt road: damaged Rocket-Head Warehouse with the Cuban flag on the left, Main HQ behind it,
  convoy trucks and tan jeep on the road, cylindrical water tank behind them, brick Chimney and
  balcony scaffold on the right).

None of these Activision images are freely licensed, so none were copied into the repo.

## Scale

On the 512 px BO1 overhead (`Map_Crisis_BO.png`):

- The two beached LCVP Higgins landing craft on the north beach (`A2` and `A3`) measure roughly
  18 × 36 px (real LCVP is ~3.3 × 11 m → ~0.26–0.28 m/px).
- The military cargo trucks along the south convoy road (`D3`/`E3`) measure roughly 12 × 24 px
  (real ZIL-157 / GAZ-63 is ~2.3 × 6.7 m → ~0.25–0.27 m/px).
- The brick smokestack in `E4` measures ~14 px across (~3.6 m diameter) and the wooden/steel water
  silo in `D3`/`D4` measures ~15 px (~3.9 m diameter).
- We use **`CRISIS_SCALE = 0.26` m/px** (`3.85 px/m`) with origin at `(250, 256)`.
- Resulting playable outline (`CRISIS_OUTLINE`): **63.44 m east–west** (`x ∈ [-32.76, +30.68]`)
  by **120.12 m north–south** (`z ∈ [-61.36, +58.76]`), matching Crisis's long Cuban coastal base.

## Layout in words

A long north–south Cuban coastal missile compound bordered by turquoise Caribbean shallows to the
north and north-west and tropical jungle hillsides inland to the east and south.

- **North Beach & Shallows (`A2`/`A3`).** Op 40 (Team 0) spawn. Gently curved sandy shoreline
  stepping smoothly down in 0.30 m terraces (`0.0` → `-0.30` → `-0.60`, well under `PLAYER.stepHeight`)
  beneath turquoise surf (`y = -0.18`) so players wade freely and walk back out anywhere without
  traps. Features two beached landing craft (Higgins boats with lowered south bow ramps), a low
  timber dock (`A2`), sandbag lines, and a distant out-of-bounds sea islet with a table, chair and
  palm tree to the north.
- **Jungle Canyon (`A2`–`B4`).** Seven traced coastal limestone rock outcrops crowned with palm
  trees split the northern approach into three distinct lanes: the **West Barracks Lane**, the
  **Center Canyon** leading straight to the Central Bunker, and the **East B4 Coastal Cove**.
- **West Compound (`B2`/`C2`/`D2`).** Military camo-netted guard shed and long supply barracks in
  `B2`, coastal concrete watch-post flush with the west edge in `C2`, terracotta-roofed **Cuban
  Villa** (`C2`, housing the bookshelf Easter egg), parked tan jeep, and a concrete L-wall in the
  south-west courtyard.
- **Central Coastal Concrete Bunker (`C3`/`C4`).** The brutalist concrete centrepiece spanning the
  waist of the map. Ground level (`y = 0`) houses the West Command Vestibule and East Missile
  Warhead Room (Domination **B**, open nuclear warhead on a steel cradle, consoles, and a barred
  east observation window overlooking the scenic out-of-bounds Hidden Nuclear Warhead Warehouse).
  Two wide exterior concrete staircases (north-west and south-east) climb to the elevated
  **Concrete Bunker Roof Deck (`y = 3.6 m`)** with firing parapets, open drop-off edges, sandbag
  emplacements, concrete vent hatch, and coastal radar dish.
- **Main Two-Storey Cuban HQ (`D2`/`D3`).** Iconic terracotta-roofed colonial stucco headquarters
  (battle-damaged roof with two raftered holes). Ground floor (`y = 0`) connects to the West
  Courtyard, Central Bunker yard, Rocket Hangar alley, and Covered East Veranda. Two staircases
  (interior west stair and exterior east veranda stair) climb to the **2nd Floor (`y = 3.6 m`)**
  and open East Balcony overlooking the Central Bunker and Main Convoy Road.
- **Rocket-Head Warehouse (`D3`/`E3`).** Battle-damaged plaster and half-torn corrugated metal
  hangar from the loading screen, with exposed roof beams, stepped east concrete porch, Cuban flag
  hanging beside the double doors, a rocket nosecone cradled inside, and a wrecked truck chassis
  outside its south-east corner.
- **Main Dirt Convoy Road (`D3`/`E3`).** Wide dirt road running south from the Central Bunker to
  the Tropas spawn, lined with three olive military cargo trucks, a tan Cuban jeep, and the tall
  cylindrical wooden/steel water tank silo (`D3`/`D4`).
- **East Missile Assembly Hangar & Brick Chimney Balcony (`D4`/`E4`).** Corrugated industrial
  hangar flush against the east edge with an interior steel catwalk (`y = 3.4 m`) and stairs. An
  upper south doorway opens directly onto the 360-degree elevated steel **Chimney Balcony
  (`y = 3.4 m`)** wrapping the 16.5 m brick smokestack, with open drop-off edges overlooking the
  south convoy road and Tropas spawn.
- **South Compound (`E3`/`E4`).** Tropas (Team 1) spawn staging road with sandbag nests, crates,
  and the SE concrete blast wall.

## Callouts (approximate centres, metres)

| Callout | Grid | World `(x, z)` | Notes |
|---|---|---|---|
| North Beach / Shallows | A2/A3 | `0, -52` | Team 0 (Op 40) spawn, wadeable surf (`y = -0.60..-0.30`), 2 landing craft |
| Timber Dock | A2 | `-18.0, -51.3` | Low timber pier jutting north into shallows (`y = 0.12`) |
| West Landing Craft | A2 | `-22.2, -41.5` | Beached Higgins boat, lowered south ramp (`y = 0.22`) |
| North-Center Landing Craft | A3 | `-4.5, -50.2` | Surf Higgins boat, lowered south ramp (`y = 0.05`) |
| NW Jungle / Dom A | B2 | `-15.5, -26.0` | Domination A, junction between beach & west barracks |
| Center Jungle Canyon | B3 | `-1.0, -22.0` | Open canyon lane flanked by palm-topped limestone outcrops |
| B4 East Coastal Cove | B4 | `23.0, -18.0` | Eastern coastal bluff, sandbag nest, leads into C4 Bunker |
| B2 Camo Barracks | B2 | `-18.5, -13.0` | Long supply barrack & guard shed under overhead camo netting |
| C2 Coastal Watch-Post | C2 | `-30.0, 0.2` | Concrete guardhouse flush on west edge |
| C2 Cuban Villa | C2 | `-19.0, 3.1` | Terracotta-roofed stucco house, bookshelf Easter egg inside |
| Central Bunker Vestibule | C3 | `1.0, 0.5` | Brutalist concrete west chamber, consoles & firing slits |
| Central Bunker Warhead Room | C4 | `11.5, 0.5` | Domination B & S&D A, open warhead, window to Hidden Warehouse |
| Central Bunker Roof Deck | C3/C4 | `10.0, 0.5` | Elevated concrete roof (`y = 3.6 m`), radar dish, sandbags, NW & SE stairs |
| Main HQ Building | D2/D3 | `-7.9, 23.4` | Two-storey terracotta HQ (`y = 0` & `3.6 m`), interior & veranda stairs |
| Main HQ East Balcony | D3 | `1.9, 20.3` | Elevated veranda deck (`y = 3.6 m`) overlooking Convoy Road |
| Water Silo | D3/D4 | `15.0, 29.5` | Tall cylindrical wooden/steel tank beside Convoy Road |
| Main Convoy Road | D3/E3 | `10.5, 35.0` | Dirt road with 3 olive trucks & tan jeep; Domination C at `(9.5, 35.0)` |
| Rocket-Head Warehouse | D3/E3 | `0.0, 43.5` | Damaged shed from loading screen, Cuban flag, rocket nosecone inside; S&D B at `(5.8, 34.5)` |
| East Missile Hangar | D4/E4 | `24.6, 34.0` | Industrial assembly hall, interior catwalk (`y = 3.4 m`) & stairs |
| Brick Chimney Balcony | E4 | `21.5, 46.8` | 16.5 m brick smokestack wrapped by walkable steel balcony (`y = 3.4 m`) |
| South Compound | E3/E4 | `10.0, 55.0` | Team 1 (Tropas) spawn staging road & sandbag defenses |

## Key distances

- Team 0 (North Beach) to Team 1 (South Compound): **98.2 m** minimum straight-line separation
  (~105–115 m on foot along the central or side lanes).
- Domination **B** (Central Bunker Warhead Room, `11.5, 0.5`) to nearest Team 0 spawn: **47.0 m**;
  to nearest Team 1 spawn: **51.2 m** (within **8.3%** symmetry).
- Domination **A** (`-15.5, -26.0`): ~20 m from nearest Team 0 spawn; Domination **C**
  (`9.5, 35.0`): ~17 m from nearest Team 1 spawn.
- S&D Attackers (North Beach) to Site **A** (Central Bunker): **52.8 m**; to Site **B** (Rocket
  Hangar Courtyard): **84.0 m**.

## Verified sightlines

- **Central Bunker Roof Deck → North Canyon**: `(4.5, 5.2, -4.5)` to `(0, 1.6, -34)` — clear.
- **Main HQ 2nd Floor North Window → Bunker Roof**: `(-4.5, 5.2, 17.2)` to `(4.5, 5.2, 5.5)` — clear.
- **Main HQ 2nd Floor East Balcony → Main Convoy Road**: `(2.2, 5.2, 20.5)` to `(10.5, 1.6, 36.0)` — clear.
- **Brick Chimney Balcony → Rocket-Head Warehouse Entrance**: `(19.0, 5.0, 46.8)` to `(4.8, 1.6, 43.5)` — clear.
- **C4 Missile Room → Hidden Nuclear Warhead Warehouse**: `(24.0, 1.6, 0.5)` to `(31.5, 1.2, 0.5)` — clear through the east barred observation bay.
- **Spawn-to-spawn**: Team 0 North Beach `(1.5, 1.6, -54.5)` to Team 1 South Compound `(6.0, 1.6, 56.5)` — completely blocked by the outcrops, Central Bunker, and buildings.
- **West Villa vs. Central Bunker**: `(-19.0, 1.6, 0.5)` to `(1.0, 1.6, 0.5)` — blocked by the C2/C3 limestone spine.

## Spawns and objectives

- **TDM**: 10 Team 0 (Op 40) spawns on the North Beach (`A2`/`A3`), 10 Team 1 (Tropas) spawns in
  the South Compound (`E3`/`E4`), spaced `> 2 m` within each team and `>= 98 m` apart across teams.
- **FFA**: 18 spawns distributed across the beach, jungle lanes, West Villa, Central Bunker
  ground & Roof Deck (`y = 3.6`), Main HQ ground & 2nd Floor (`y = 3.6`), Convoy Road, Rocket
  Warehouse, East Hangar, and Brick Chimney Balcony (`y = 3.4`).
- **Domination**: `A` in the NW Jungle/Barracks approach, `B` inside the C4 Bunker Warhead Room,
  `C` on the South Convoy Road courtyard (radius `3.0 m` each).
- **S&D**: 8 Attackers on the North Beach, 8 Defenders in the South Compound; Site `A` in the C4
  Bunker Warhead Room (`12.0, 0, 3.0`), Site `B` by the Rocket-Head Warehouse courtyard
  (`5.8, 0, 34.5`), radius `1.6 m`, `team: 1`.
- **Headquarters**: 8 rotating points (`hq1`–`hq8`, radius `2.8–3.2 m`) covering the Bunker
  Warhead Room, Bunker Roof Deck, Main HQ Ground & 2nd Floor, C2 Cuban Villa, B4 East Cove, East
  Missile Hangar, and North Beach Landing Zone.
- **Presets**: `day` (default `Coastal Day`, `cs_skyCoast`) and `sunset` (`Cuban Sunset`,
  `cs_skySunset`).
