# WMD (Black Ops, 2010): layout reference

What `src/shared/maps/wmd.ts` is built from. Coordinates are our metres: +x east, +z south (north is up on `Map_WMD_BO.png`), y up. Yaw 0 faces north (`-z`). Origin `(0, 0)` sits at overhead pixel `(256, 256)`.

## Sources

- Call of Duty Wiki, WMD (`mp_russianbase`): https://callofduty.fandom.com/wiki/WMD_(map) (read through the MediaWiki API). Abandoned Soviet Nova-6 chemical facility on snowy Mount Yamantau; north-south industrial base flanked by a freight railway outside the west fence, tall numbered silos ("1", "2") outside the north-east edge, a sweeping curved rail loop around Central Processing, and elevated catwalks & two-storey sniper perches across mid.
- BO1 colour overhead with A1..E5 grid (Prima-guide style, 512 px): `Map_WMD_BO.png`
- BO1 minimap (512 px): `WMD_MiniMap_BO.png`
- BO1 bird's-eye views (`Bird's_Eye_View_WMD_BO.png`, `Bird's_Eye_View_2_WMD_BO.jpg`) and loading screen (`Bare_Load_Screen_WMD_BO.jpg`)
- Remaster minimaps (`WMD_MiniMap_BO4.png`, `WMD_MiniMap_BOCW.png`, `WMD_MiniMap_BO6.png`) used to cross-check building footprints and openings.

None of these Activision images were copied into the repo; `docs/maps/wmd/` contains only our own overhead renders.

## Scale

`WMD_SCALE = 0.27` m per pixel on the 512 px BO1 overhead (~3.70 px/m). Cross-checks:
- Playable footprint spans `x = px(84)..px(418)` (`-46.44 .. +43.74 m`, ~90.2 m E–W) by `z = pz(48)..pz(468)` (`-56.16 .. +57.24 m`, ~113.4 m N–S).
- Central Processing Steam Hall (`C3`), twin silos (`A4`), Building 3 (`D2–D3`), curved rail track (`B3–C4`), and South Command Hall (`E2–E4`) all match realistic Soviet industrial proportions and door/truck scales.

## Layout in words

A large snowy north-south industrial base with three main lanes wrapping around the double-height Central Processing hall:
- **North Compound (A3–A4, Team 0 spawn):** Pump House, circular Silo Base, north snowy yard (Domination A), overhead steam pipe running south into Central Processing, and twin tall silos `"1"` and `"2"` towering just beyond the NE fence.
- **West Lane (B2–C1–D2):** NW Warehouse, elevated **West Pipe Catwalk & Guardhouse Sniper Tower** (`y = 3.4`) overlooking mid, West Loading Bay (`C1`) beside the out-of-bounds freight railway, and the alley down to Building 3.
- **Middle (C3):** **Central Processing Steam Hall** — blue-corrugated two-storey bay with twin giant Nova-6 vats, smokestacks `"4"` and `"3"`, exterior west stairs & interior east stairs to the `y = 3.6` upper walkway, and Domination B at the south entrance.
- **East Lane (B3–C4–C5):** The sweeping **Curved Rail Track** looping around Central Processing past the two-storey **East Wing `"2"`** brick/concrete warehouse (`y = 3.6` sniper gallery & covered C4 loading dock, S&D B).
- **South Zone (D2–E4, Team 1 spawn):** **Building `"3"`** (long brown-roofed two-storey barracks with exterior west stairs and north-facing `y = 3.4` balcony, S&D A inside), semi-open **SE Garage Shed** (Domination C), and the white-roofed **South Command Hall** with twin rooftop HVAC units and the SE spawn plaza.

## Callouts (approximate centres, metres)

| callout | grid | x, z | notes |
|---|---|---|---|
| North Compound | A3–A4 | 10, -45 | Team 0 spawn, Pump House, Silo Base, Dom A `(12.2, -33.2)` |
| NW Warehouse | B2 | -20, -29 | snow-roofed industrial bay, HQ8 |
| West Catwalk & Guardhouse | B2–C2 | -25, -13 | elevated steel bridge & 2F sniper tower (`y = 3.4`) |
| West Loading Bay | C1 | -36, -5 | container, loading dock, freight train outside fence |
| Central Processing | C3 | 0, -5 | twin vats, upper walkway (`y = 3.6`), Dom B `(-2.0, 0.5)` |
| Curved Rail Track | B3–C4 | 20, -8 | sweeping rail loop around Central Processing |
| East Wing "2" | C4–C5 | 34, -2 | 2F sniper gallery (`y = 3.6`), covered C4 dock, S&D B `(20.0, 8.5)` |
| Building "3" | D2–D3 | -16, 20 | brown-roofed 2F barracks (`y = 3.4` balcony), S&D A `(-16.5, 20.0)` |
| SE Shed | D3–D4 | 12, 34 | open corrugated garage, Dom C `(12.0, 34.5)` |
| South Command Hall | E2–E4 | 0, 50 | Team 1 spawn plaza east, rooftop HVAC units |
