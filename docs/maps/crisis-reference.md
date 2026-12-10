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
- BO1 aerial bird's-eye overview screenshot: `Overview_Crisis_BO.png`.
- BO1 loading screen: `Bare_Load_Screen_Crisis_BO.jpg`.
- BO1 Xbox 360 in-game walkthrough captures (20+ angles): used to verify the real coastal
  beach-to-plateau uphill rise (`y = -0.60 -> 0.0 -> 1.6 m`), natural limestone Rock Arch over
  the beach canyon ascent, olive-drab landing craft with white stars, elevated sandbagged West
  Coastal Cliff Overlook, west tunnel arch under suspended camo netting, Central Bunker heavy
  steel vault door, wire-mesh barred bays with yellow hazard signs, curved control consoles under
  concrete ceiling beams, angled blast-arch exits with yellow-black hazard stripes, Main HQ
  cracked terracotta floors, timber ceiling joists, `"REVOLUCION SI"` exterior stucco graffiti and
  wooden 2F veranda, Rocket-Head Warehouse pitched roof with exposed upper trusses and grid
  windows, East Hangar steep pitched corrugated gable roof with front concrete loading steps,
  covered 360° steel canopy roof around the brick Chimney Balcony, coopered-wood Water Silo with
  iron hoops, and adjacent horizontal fuel tank with red steel service stairs.

None of these Activision images are freely licensed, so none were copied into the repo.

## Scale

On the 512 px BO1 overhead (`Map_Crisis_BO.png`):

- The two beached amphibious landing craft on the north beach (`A2` and `A3`) measure roughly
  18 × 36 px (~3.6 × 10 m → ~0.26–0.28 m/px).
- The military cargo trucks along the south convoy road (`D3`/`E3`) measure roughly 12 × 24 px
  (real ZIL-157 / GAZ-63 is ~2.3 × 6.7 m → ~0.25–0.27 m/px).
- The brick smokestack in `E4` measures ~14 px across (~3.6 m diameter) and the coopered-wood
  water silo in `D3`/`D4` measures ~15 px (~3.9 m diameter).
- We use **`CRISIS_SCALE = 0.26` m/px** (`3.85 px/m`) with origin at `(250, 256)`.
- Resulting playable outline (`CRISIS_OUTLINE`): **63.44 m east–west** (`x ∈ [-32.76, +30.68]`)
  by **120.12 m north–south** (`z ∈ [-61.36, +58.76]`), matching Crisis's long Cuban coastal base.

## Elevation Profile (`CRISIS_LEVELS`)

- **Shallows seabed**: `y = -0.60 m`, **wet shoreline terrace**: `y = -0.30 m`, **Caribbean
  water sheet**: `y = -0.22 m` (render-only).
- **Dry North Beach sand (`z ∈ [-50, -35]`)**: `y = 0.0 m`.
- **Coastal Uphill Ramps (`z ∈ [-35, -27]`)**: two wide sandy ramps (`20%` grade, `0.0 -> 1.6 m`)
  climbing up the West Beach Lane and Center Canyon under the natural limestone Rock Arch,
  flanked on the west ridge by the elevated **West Coastal Cliff Overlook (`y = 1.6 m`)**.
- **Inland Jungle & Missile Compound Plateau (`z >= -27`)**: `y = 1.6 m`.
- **East Hangar Catwalk & Covered Brick Chimney Balcony**: `y = 5.0 m` (`1.6 + 3.4 m`), canopy
  roof at `y = 7.75 m`.
- **Central Bunker Roof Deck & Main HQ 2nd Floor**: `y = 5.2 m` (`1.6 + 3.6 m`).
- **Main HQ Terracotta Roof**: `y = 9.0 m` (`5.2 + 3.8 m`).

## Layout in words

A long north–south Cuban coastal missile compound climbing uphill from turquoise Caribbean
shallows on the north coast onto an elevated tropical plateau bordered by lush jungle hillsides.

- **North Beach & Shallows (`A2`/`A3`).** Op 40 (Team 0) spawn. Gently curved sandy shoreline
  stepping smoothly down in 0.30 m terraces (`0.0` → `-0.30` → `-0.60`, well under `PLAYER.stepHeight`)
  beneath turquoise surf (`y = -0.22`) so players wade freely and walk back out anywhere without
  traps. Features two olive-drab sloped-prow amphibious landing craft stenciled with crisp white
  five-point military stars, a low timber dock (`A2`), beach sandbag lines, and a distant sea
  islet with a table, chair and palm tree out to the north.
- **Coastal Ascent, Natural Rock Arch & West Cliff Overlook (`A2`–`B3`).** Two wide smooth sandy
  coastal ramps (`z = -35..-27`) climb from `y = 0.0 m` up to the elevated `y = 1.6 m` inland
  plateau. The Center Canyon ramp passes right under a sculpted dark limestone **Natural Rock
  Arch** crowned with palms, while the west coastal ridge forms a sandbagged **Coastal Cliff
  Overlook (`y = 1.6 m`)** looking down over the West Landing Craft and surf.
- **Jungle Canyon & West Tunnel Arch (`B2`–`B4`).** Seven dark coastal limestone outcrops topped
  with palms divide the northern plateau into three lanes: the **West Barracks Lane** (entering
  through a limestone/concrete tunnel arch under suspended overhead olive camo netting), the
  **Center Canyon** approaching the Central Bunker, and the **East B4 Coastal Cove**.
- **West Compound (`B2`/`C2`/`D2`).** Military camo-netted guard shed and long supply barracks in
  `B2`, coastal concrete watch-post flush with the west edge in `C2`, pitched-roof terracotta
  **Cuban Villa** (`C2`, terracotta tile floor and Dr. Richtofen bookshelf Easter egg), parked
  tan jeep, and a concrete L-wall in the south-west courtyard.
- **Central Coastal Concrete Bunker (`C3`/`C4`).** Brutalist concrete centrepiece seated on the
  `y = 1.6 m` plateau. Ground level houses the West Command Vestibule and East Missile Warhead
  Room (Domination **B**, open nuclear warhead on steel cradle), upgraded with a heavy steel
  vault door frame & open armored leaf, angled concrete blast-arch exits with yellow-black
  hazard-striped thresholds, wire-mesh barred observation bay with conduit pipes and yellow
  triangular hazard signs overlooking the Hidden Nuclear Warhead Warehouse, and curved analog
  control consoles under poured concrete ceiling beams. Two broad exterior staircases climb to
  the **Concrete Bunker Roof Deck (`y = 5.2 m`)** with firing parapets, open drop-off edges,
  sandbag cover, concrete vent hatch, and coastal radar dish.
- **Main Two-Storey Cuban HQ (`D2`/`D3`).** Colonial stucco headquarters (`y = 1.6 -> 5.2 m`)
  with cracked terracotta clay floors on both storeys, exposed dark timber ceiling joists,
  arched window headers, `"REVOLUCION SI"` exterior plaster graffiti, a solid terracotta roof
  (`y = 9.0 m`) with authentic timber-raftered skylight damage, and a covered wooden 2F east
  veranda overlooking the Rocket-Head Warehouse and Convoy Road.
- **Rocket-Head Warehouse (`D3`/`E3`).** Weathered concrete and corrugated metal hangar with a
  pitched corrugated gable roof over the north/central bays, exposed dark steel upper gable roof
  trusses over the battle-damaged south end, weathered industrial grid windows, front concrete
  loading steps with cheek walls, Cuban flag beside the doors, rocket nosecone cradled inside,
  and wrecked truck chassis outside the south-east corner.
- **Main Dirt Convoy Road, Water Silo & Fuel Tank (`D3`/`E3`).** Wide dirt road (`y = 1.6 m`)
  running south from the Central Bunker to the Tropas spawn, lined with three olive military
  cargo trucks, a tan Cuban jeep, the coopered-wood **Water Silo** bound with riveted iron hoops
  (`D3`/`D4`), and an adjacent horizontal metal **Fuel Tank** with walkable red steel service
  stairs.
- **East Missile Assembly Hangar & Covered Brick Chimney Balcony (`D4`/`E4`).** Corrugated
  industrial hangar with a steep pitched corrugated gable roof (`y = 7.4 -> 9.6 m`), front
  concrete loading steps with side wing walls and metal awning, arched grid bay windows, and an
  interior steel catwalk (`y = 5.0 m`) opening directly onto the 360-degree elevated steel
  **Chimney Balcony (`y = 5.0 m`)** wrapping the towering 18 m brick smokestack beneath a
  cantilevered weathered corrugated steel canopy roof (`y = 7.75 m`).
- **South Compound (`E3`/`E4`).** Tropas (Team 1) spawn staging road (`y = 1.6 m`) with sandbag
  nests, crates, and the SE concrete blast wall.

## Callouts (approximate centres, metres)

| Callout | Grid | World `(x, y, z)` | Notes |
|---|---|---|---|
| North Beach / Shallows | A2/A3 | `0, -0.3, -52` | Team 0 (Op 40) spawn, wadeable surf (`y = -0.60..-0.30`), 2 landing craft |
| Timber Dock | A2 | `-18.0, 0.12, -51.3` | Low timber pier jutting north into shallows |
| West Landing Craft | A2 | `-22.2, 0.22, -42.5` | Olive-drab amphibious craft w/ white stars & lowered south ramp |
| North-Center Landing Craft | A3 | `-4.5, 0.05, -50.2` | Surf amphibious craft w/ white stars & lowered south ramp |
| West Coastal Cliff Overlook | B2 | `-27.2, 1.6, -30.5` | Elevated sandbagged bluff looking down over beach & landing craft |
| Natural Limestone Rock Arch | B3 | `-2.6, 0.9, -30.1` | Sculpted rock arch bridging the sandy uphill Center Canyon ramp |
| NW Jungle / Dom A | B2 | `-15.5, 1.6, -26.0` | Domination A, junction between beach ramps & west tunnel arch |
| Center Jungle Canyon | B3 | `-1.0, 1.6, -22.0` | Elevated canyon lane flanked by dark limestone cliffs |
| B4 East Coastal Cove | B4 | `23.0, 1.6, -18.0` | Eastern coastal bluff, sandbag nest, leads into C4 Bunker |
| B2 Camo Barracks | B2 | `-18.5, 1.6, -13.0` | Supply barrack & guard shed under suspended overhead camo netting |
| C2 Coastal Watch-Post | C2 | `-30.0, 1.6, 0.2` | Concrete guardhouse flush on west edge |
| C2 Cuban Villa | C2 | `-19.0, 1.6, 3.1` | Pitched terracotta-roofed stucco house, bookshelf Easter egg inside |
| Central Bunker Vestibule | C3 | `1.0, 1.6, 0.5` | Brutalist concrete west chamber, vault door & control consoles |
| Central Bunker Warhead Room | C4 | `11.5, 1.6, 0.5` | Domination B & S&D A, open warhead, barred window to Hidden Warehouse |
| Central Bunker Roof Deck | C3/C4 | `10.0, 5.2, 0.5` | Elevated concrete roof (`y = 5.2 m`), radar dish, sandbags, NW & SE stairs |
| Main HQ Building | D2/D3 | `-7.9, 1.6, 23.4` | Two-storey terracotta HQ (`y = 1.6` & `5.2 m`), `"REVOLUCION SI"` graffiti |
| Main HQ East Balcony | D3 | `1.9, 5.2, 20.3` | Covered wooden 2F veranda overlooking Rocket Warehouse & Convoy Road |
| Water Silo & Fuel Tank | D3/D4 | `15.0, 1.6, 33.0` | Coopered-wood silo w/ iron hoops + horizontal fuel tank w/ red steel stairs |
| Main Convoy Road | D3/E3 | `10.5, 1.6, 35.0` | Dirt road with 3 olive trucks & tan jeep; Domination C at `(9.5, 1.6, 35.0)` |
| Rocket-Head Warehouse | D3/E3 | `0.0, 1.6, 43.5` | Pitched roof & exposed trusses, grid windows, Cuban flag, rocket nosecone; S&D B at `(5.8, 1.6, 34.5)` |
| East Missile Hangar | D4/E4 | `24.6, 1.6, 34.0` | Steep pitched corrugated gable hall, concrete loading steps, catwalk (`y = 5.0 m`) |
| Covered Chimney Balcony | E4 | `21.5, 5.0, 46.8` | 18 m brick smokestack wrapped by covered 360° steel balcony (`y = 5.0 m`, canopy `7.75 m`) |
| South Compound | E3/E4 | `10.0, 1.6, 55.0` | Team 1 (Tropas) spawn staging road & sandbag defenses |

## Key distances

- Team 0 (North Beach) to Team 1 (South Compound): **98.2 m** minimum straight-line separation
  (~105–115 m on foot climbing the coastal ramps and along the central or side lanes).
- Domination **B** (Central Bunker Warhead Room, `11.5, 1.6, 0.5`) to nearest Team 0 spawn:
  **47.0 m**; to nearest Team 1 spawn: **51.2 m** (within **8.3%** symmetry).
- Domination **A** (`-15.5, 1.6, -26.0`): ~20 m from nearest Team 0 spawn; Domination **C**
  (`9.5, 1.6, 35.0`): ~17 m from nearest Team 1 spawn.
- S&D Attackers (North Beach) to Site **A** (Central Bunker): **52.8 m**; to Site **B** (Rocket
  Hangar Courtyard): **84.0 m**.

## Spawns and objectives

- **TDM**: 10 Team 0 (Op 40) spawns on the North Beach (`A2`/`A3`, `y = -0.60..0.0`), 10 Team 1
  (Tropas) spawns in the South Compound (`E3`/`E4`, `y = 1.6`), spaced `> 2 m` within each team
  and `>= 98 m` apart across teams.
- **FFA**: 18 spawns distributed across the beach, West Coastal Cliff Overlook (`y = 1.6`),
  jungle lanes, West Villa, Central Bunker ground (`1.6`) & Roof Deck (`5.2`), Main HQ ground
  (`1.6`) & 2nd Floor (`5.2`), Convoy Road, Rocket Warehouse, East Hangar, and Covered Brick
  Chimney Balcony (`5.0`).
- **Domination**: `A` in the NW Jungle/Barracks approach (`y = 1.6`), `B` inside the C4 Bunker
  Warhead Room (`y = 1.6`), `C` on the South Convoy Road courtyard (`y = 1.6`, radius `3.0 m`).
- **S&D**: 8 Attackers on the North Beach, 8 Defenders in the South Compound; Site `A` in the C4
  Bunker Warhead Room (`12.0, 1.6, 3.0`), Site `B` by the Rocket-Head Warehouse courtyard
  (`5.8, 1.6, 34.5`), radius `1.6 m`, `team: 1`.
- **Headquarters**: 8 rotating points (`hq1`–`hq8`, radius `2.8–3.2 m`) covering the Bunker
  Warhead Room, Bunker Roof Deck (`5.2`), Main HQ Ground & 2nd Floor (`5.2`), C2 Cuban Villa, B4
  East Cove, East Missile Hangar, and North Beach Landing Zone (`0.0`).
- **Presets**: `day` (default `Coastal Day`, `cs_skyCoast`) and `sunset` (`Cuban Sunset`,
  `cs_skySunset`).
