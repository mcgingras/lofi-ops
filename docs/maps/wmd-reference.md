# WMD (Black Ops, 2010): layout reference

What `src/shared/maps/wmd.ts` is built from. Coordinates are our metres: +x east, +z south (north is up on `Map_WMD_BO.png`), y up. Yaw 0 faces north (`-z`). Origin `(0, 0)` sits at overhead pixel `(256, 256)`.

## Sources

- Call of Duty Wiki, WMD (`mp_russianbase`): https://callofduty.fandom.com/wiki/WMD_(map) (read through the MediaWiki API). Abandoned Soviet Nova-6 chemical facility on snowy Mount Yamantau; north-south industrial base flanked by a freight railway outside the west fence, tall numbered silos ("1", "2") outside the north-east edge, a sweeping curved rail loop around Central Processing, and elevated catwalks & two-storey sniper perches across mid.
- BO1 colour overhead with A1..E5 grid (Prima-guide style, 512 px): `Map_WMD_BO.png`
- BO1 minimap (512 px): `WMD_MiniMap_BO.png`
- BO1 bird's-eye views (`Bird's_Eye_View_WMD_BO.png`, `Bird's_Eye_View_2_WMD_BO.jpg`), loading screen (`Bare_Load_Screen_WMD_BO.jpg`), and Xbox 360 BO1 gameplay tour captures (`A3/B3` north road, `C1` loading dock, `C2` rooftop deck, `C3` open rail/boiler hall & 2F catwalk, `C4` flatbed cable-reel truck & East Wing `"2"`, `D2–D3` Building `"3"` rail-trench warehouse & gable, `D3–D4` elevated grated sniper catwalk & conveyor bridge, `E2–E3` South Command Hall 2F).
- Remaster minimaps (`WMD_MiniMap_BO4.png`, `WMD_MiniMap_BOCW.png`, `WMD_MiniMap_BO6.png`) used to cross-check building footprints and openings.

None of these Activision images were copied into the repo; `docs/maps/wmd/` contains only our own overhead renders.

## Scale

`WMD_SCALE = 0.27` m per pixel on the 512 px BO1 overhead (~3.70 px/m). Cross-checks:
- Playable footprint spans `x = px(84)..px(418)` (`-46.44 .. +43.74 m`, ~90.2 m E–W) by `z = pz(48)..pz(468)` (`-56.16 .. +57.24 m`, ~113.4 m N–S).
- Central Processing (`C3`), twin silos (`A4`), Building `"3"` (`D2–D3`), curved rail road (`B3–C4`), D3–D4 sniper catwalk & conveyor bridge, and two-storey South Command Hall (`E2–E4`) all match realistic Soviet industrial proportions and door/truck scales.

## Layout in words

A large snowy north-south industrial base with three main lanes wrapping around the double-height Central Processing hall:
- **North Compound (A3–A4, Team 0 spawn):** High concrete blast walls along the north spawn road & silo yard (including the yellow pipe bending 90° down into the snow), overhead steel pipe bridge, Pump House, circular Silo Base, north snowy yard (Domination A), overhead steam pipe running south into Central Processing, and twin tall silos `"1"` and `"2"` towering beyond the NE fence.
- **West Lane (B2–C1–D2):** NW Warehouse (`B2`), elevated **West Pipe Catwalk & Guardhouse Sniper Tower** (`y = 3.4`) with yellow tubular safety railings and an accessible snowy C2 rooftop deck facing the corrugated storage hut roof, **West Loading Dock (`C1`)** raised `y = 0.85 m` concrete dock with black-and-yellow hazard curb and smooth ramps beside the out-of-bounds freight railway, and the west alley down to Building `"3"`.
- **Middle (C3):** **Central Processing Rail & Boiler Hall** — blue-corrugated two-storey bay with upper & lower clerestory windows, sloped snow mid-awning, SE timber lean-to porch, NE overhead hoist beam, and twin massive ringed smokestacks `"4"` and `"3"` rising above the pitched snow roof. Inside: an open 1F industrial floor with recessed steel rail tracks, steppable machinery pad, NW boiler manifold & control console banks, overlooked by a 2F diamond-plate catwalk (`y = 3.6`) with yellow safety railings reached by exterior west stairs and interior SW stairs; Domination B at the south entrance.
- **East Lane (B3–C4–C5):** The sweeping **Curved Rail Road** looping around Central Processing past the **flatbed truck carrying the giant wooden cable reel**, weathered wooden fence with a wide pass-through gap beneath the thick yellow overhead pipe from Building `"3"`, low white-trimmed north utility shed with rooftop AC unit, stacked twin horizontal fuel tanks, thick rusted overhead pipe, and two-storey **East Wing `"2"`** (`y = 3.6` sniper gallery with warm-lit upper windows, dark ringed `"2"`, and walkable C4 roofed loading deck, S&D B).
- **South Zone (D2–E4, Team 1 spawn):** **Building `"3"`** (steep brown-gabled rail-trench warehouse with rooftop dormer cupola, white `"3"` & wall AC unit on its east gable, open 1F recessed rail bay & barrel platform, yellow-railed `y = 3.4` balcony, S&D A inside), the iconic **D3–D4 Elevated Grated Sniper Catwalk & Torn-Roof Conveyor Bridge** (`y = 3.6`, wide open underneath for Domination C, linked north toward Building `"3"`'s gable, east to SE Yard exterior stairs, and south into South Command Hall 2F), and the **two-storey white-roofed South Command Hall (`E2–E3`)** with twin rooftop HVAC units, yellow-railed interior stairs up to 2F (`y = 3.6`), and the E4 spawn plaza.

## Callouts (approximate centres, metres)

| callout | grid | x, z | notes |
|---|---|---|---|
| North Compound | A3–A4 | 10, -45 | Team 0 spawn, blast walls, pipe bridge, Pump House, Silo Base, Dom A `(12.2, -33.2)` |
| NW Warehouse | B2 | -20, -29 | snow-roofed industrial bay, HQ8 |
| West Catwalk & Guardhouse | B2–C2 | -25, -13 | yellow-railed pipe bridge, 2F sniper tower & snowy C2 roof deck (`y = 3.4`) |
| West Loading Dock | C1 | -36, 1 | raised `y = 0.85` hazard-curb loading dock, container, freight train outside fence |
| Central Processing | C3 | 0, -8 | open 1F rail/boiler hall, 2F diamond-plate catwalk (`y = 3.6`), stacks `"4"`/`"3"`, Dom B `(-2.0, 0.5)` |
| Curved Rail Road | B3–C4 | 16, -2 | rail loop, flatbed cable-reel truck, wooden fence gap & yellow overhead pipe |
| East Wing "2" | C4–C5 | 34, -2 | 2F sniper gallery (`y = 3.6`), north utility shed, stacked twin tanks, walkable C4 deck, S&D B `(20.0, 8.5)` |
| Building "3" | D2–D3 | -13, 21 | brown gabled rail-trench warehouse (`y = 3.4` balcony, white `"3"` & AC on east gable), S&D A `(-16.5, 20.0)` |
| Sniper Catwalk & Bridge | D3–D4 | 12, 35 | elevated grated sniper catwalk & torn-roof conveyor bridge (`y = 3.6`), Dom C `(12.0, 34.5)` underneath |
| South Command Hall | E2–E4 | 0, 50 | 2-storey white-roofed command hall (`y = 3.6` 2F linked to Sniper Catwalk), rooftop HVAC units, Team 1 spawn plaza |
