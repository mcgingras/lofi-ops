# Havana (Black Ops, 2010): layout reference

What `src/shared/maps/havana.ts` is built from. Coordinates are our metres: +x east, +z south
(north is up on the BO1 overhead and minimap), y up. Origin `(0, 0)` sits at overhead pixel
`(244, 248)` in the middle of the Main Boulevard (`C3`). Yaw 0 faces north (`-z`).

## Sources

- Call of Duty Wiki, Havana (`mp_cairo`): https://callofduty.fandom.com/wiki/Havana. Facts used:
  1961 Havana, Cuba; Op 40 vs. Tropas; medium urban map comparable to Invasion and Crossfire with
  two-storey sniper houses overlooking opposite ends of the main boulevard; Celia Cruz & Tito
  Puente's "Quimbara" playing on the radio in the bar (La Cantina); "Viva Fidel" wall graffiti;
  Domination A spawn trap at the north barricade courtyard.
- BO1 colour overhead with A1..E5 grid (Prima-guide style, 512 px):
  `Map Havana BO.png` (traced with pixel grid overlay).
- BO1 minimap (512 px): `Havana minimap BO.png` (dashed balcony projections on the Cantina and
  Grand Hotel, circular planters in C2 and B4, octagonal fountain in D1/E1).
- BO1 Bird's Eye View screenshot (`Bird's Eye View Havana BO.png`) & loading screen (`Bare Load Screen Havana BO.jpg`):
  Caribbean Sea / Malecón seawall off the SW Fountain Plaza, tall modernist hotel tower in SE,
  carved stone "El Bolivar" street monument, sky-blue colonial annex, overhead Cuban fiesta bunting.
- 24 actual BO1 Xbox 360 walkthrough captures:
  - SW Fountain Plaza: lower coastal terrace, 4-step octagonal stone fountain base with central
    flagpole, flanking two-storey arched colonial colonnades, out-of-bounds Malecón stone coastal
    archway & domed gazebo watchtower overlooking the sea.
  - South Spawn & Oriente Theater: vertical `"ORIENTE"` blade marquee, deep covered sidewalk canopy
    with rusted-iron trim and columns, stepped art-deco roofline, quad-barrel AA artillery carriage,
    weathered steel dumpster + tire, and `"HABANA"` open-truss rooftop skyline sign.
  - Main Boulevard: gentle street grade, wooden utility poles with Cuban pennant bunting, circular
    `"30"` speed limit signs, bearded revolutionary portrait mural at Domination B, blue-and-white
    1950s `"POLICIA NACIONAL"` patrol sedan, green-and-cream Havana city bus & white panel van at
    north, curved white modernist apartment tower with wrap-around cantilevered floor slabs and
    `"REVOLUCION"` garden wall graffiti, and the Capitolio Nacional dome on the southern horizon.
  - Interiors & West Courtyard: La Cantina 1F bar (planked floor, dark timber ceiling beams,
    pendant lamps, L-shaped bar counter with stools, bottles & red area rug), El Bolivar 1F columned
    lobby + cream sofa and 2F patterned-tile lounge + red velvet loveseat + armoire, SW Bank/Oriente
    1F diagonal black-and-white checkered floor tiles, covered wooden produce market stall in the
    West Back Alley, raised terracotta patio (`y = 0.45`) with carved balustrade & exterior concrete
    staircase up to La Cantina 2F, and white star + `"VIVE"` rooftop skyline sign.

None of these copyrighted Activision images were copied into the repository.

## Scale & Elevations

On the 512 px BO1 colour overhead, parked 1950s sedans measure ~19 × 8 px (~4.6 × 1.85 m) and the
Main Boulevard spans ~58–64 px (~14–15 m). We use `HAVANA_SCALE = 0.24` m/px (`4.17 px/m`) anchored
at pixel `(244, 248)`:

- Playable outline span: **85.92 m (E–W) × 108.48 m (N–S)**, playable floor area **5,805 m²**.
- **Elevations (`HAVANA_LEVELS`)**:
  - `plaza = -0.8 m`: lower SW Malecón Fountain Plaza coastal terrace, connected seamlessly to
    `ground = 0 m` via a wide east cobbled ramp (`x = px(130)..px(143)`, 3.12 m run) and a north
    alley cobbled ramp (`z = pz(338)..pz(350)`, 2.88 m run).
  - `ground = 0 m`: Main Boulevard, side alleys, ground-floor interiors, North & South Spawn roads.
  - `patio = +0.45 m`: raised terracotta patio in West Courtyard (`C2`) with 3-step terracotta entry
    stairs on north, south, and east sides plus a carved colonial stone balustrade.
  - `floor2 = 3.4 m`: standardised second-floor walking height across all six two-storey buildings
    (`roof1 = 3.8 m`, `roof2 = 7.0 m`). Every building carries a solid terracotta or parapet roof.
  - SW Octagonal Fountain: 4 concentric walkable stone steps (`0.20 m` each) + walkable `0.32 m`
    curb plinth (`+1.12 m` above plaza terrace, solid top with turquoise water inlay, zero pit)
    crowned by a `9.6 m` iron flagpole.

## Layout in words

An elongated north-south Cuban colonial street grid anchored by a sweeping central boulevard, paired
sniper houses at the north and south ends, opposing two-storey balcony buildings across Domination B,
cobbled flanking alleys with a produce market stall and raised terracotta courtyard, and a lower
Malecón seafront fountain plaza framed by colonial colonnades and coastal landmarks.

- **Main Boulevard (centre lane).** Runs north-south from the North Sniper House (A3) past the
  green-and-cream Havana city bus barricade, blue-and-white 1950s Policia Nacional patrol sedan,
  carved `"EL BOLIVAR"` stone monument, bearded revolutionary wall mural at Domination B, `"30"`
  speed signs, iconic white Bel Air, and olive military tarp truck beside the curved `"REVOLUCION"`
  modernist building down to the South Sniper House (E3), with the Capitolio Nacional dome rising on
  the southern horizon.
- **North End (Op 40 spawn).** Coral/cream **North Sniper House** (A3) with exterior west stairs and
  south sniper balcony overlooking the green-and-cream city bus, striped awning, and **white panel
  van** in the **North Spawn Yard** (Domination A), colonnade pavilion (A4), **NE Courtyard** palm
  planter (B4), and two-storey ochre **NE Barracks** (`"VIVA FIDEL"` graffiti).
- **West Lane (La Cantina, Market Stall & West Courtyard).** Behind the peach **NW Corner Shop**
  (A2), the **West Back Alley** passes a covered wooden **produce market stall** and shaded café
  patio into the **West Courtyard** (C2), featuring the **raised terracotta patio (`y = 0.45`)**
  with carved stone balustrade, palm planter, S&D Site A, an **exterior concrete staircase** up to
  La Cantina 2F, and the white star + `"VIVE"` rooftop skyline sign to the west. **La Cantina**
  (B2/C2) features a planked 1F bar with exposed dark timber ceiling beams, pendant lamps, L-shaped
  bar counter with stools, bottles, `"Quimbara"` radio, crimson area rug, and east wrought-iron 2F
  balcony.
- **East Lane (El Bolivar Annex, Grand Hotel & East Curve).** Sky-blue **El Bolivar Annex** (B3/C3)
  with bold `"EL BOLIVAR"` signage and wrought-iron balcony above the carved stone monument. South
  across the cross-alley stands **Grand Hotel "El Bolivar"** (C4/D4, S&D B in the south lobby) with
  the revolutionary wall mural facing B, columned 1F lobby & cream sofa, twin interior stairs,
  patterned-tile 2F lounge with crimson velvet loveseat & armoire, twin cantilevered west balconies,
  and the `"HABANA"` open-truss rooftop skyline sign. Behind the SE curve rises the 6-storey white
  modernist `"HOTEL"` tower with wrap-around cantilevered floor slabs and the `"REVOLUCION"` garden
  wall.
- **South End (Oriente Theater, Fountain Plaza & Tropas spawn).** The **SW Café & Oriente Theater /
  Bank** (D2/D3) features diagonal black-and-white checkered 1F tiles, deep covered sidewalk canopy,
  tall vertical `"ORIENTE"` blade marquee, and stepped art-deco parapet overlooking the quad-barrel
  **AA artillery carriage** and weathered steel dumpster. Wide cobbled ramps descend to the lower
  **SW Fountain Plaza (`y = -0.8`)** with its 4-step octagonal stone fountain & flagpole, flanking
  two-storey arched colonial colonnades, royal palms, Domination C, and out-of-bounds **Malecón
  coastal stone archway & domed gazebo watchtower** overlooking the Caribbean Sea.

## Callouts (approximate centres, world metres)

| callout | grid | x, z | notes |
|---|---|---|---|
| North Sniper House | A3 | -1.9, -49.9 | 2F (`3.4 m`), exterior west stairs, south balcony (`z = -43.7`) |
| North Spawn Yard | A3/A4 | 9.6, -37.4 | Op 40 spawn, Dom A (`9.6, -37.4`), green-and-cream bus (`-1.0, -33.6`), white panel van (`19.7, -35.0`) |
| NE Courtyard | B4 | 33.1, -18.7 | circular palm planter (`33.1, -18.7`), colonnade north, HQ 5 |
| NE Barracks | B3/B4 | 12.5, -25.2 | 2F (`3.4 m`), east annex, striped awning & `"VIVA FIDEL"` graffiti |
| NW Corner Shop | A2/B2 | -15.6, -31.9 | single-storey peach shop framing west flank entry |
| West Back Alley | B2/C2 | -28.3, -12.5 | wooden produce market stall (`-30.6, -21.6`), café patio & awning (`-27.8, 1.4`) |
| La Cantina | B2/C2 | -14.6, -4.8 | 2F (`3.4 m`), planked 1F bar + beams + stools + red rug, exterior SW concrete stairs, east balcony |
| West Courtyard | C2 | -18.2, 11.5 | raised terracotta patio (`y = 0.45`), balustrade, palm planter, S&D A (`-19.2, 10.1`), `"VIVE"` star skyline |
| Cigar Shop | C2/C3 | -6.2, 9.8 | single-storey terracotta shop between West Courtyard & boulevard |
| Main Boulevard | A3..E3 | 1.9, -2.4 | Dom B (`1.9, -2.4`), revolutionary mural, `"30"` signs, police patrol sedan (`2.9, -12.0`), white Bel Air (`2.9, 13.0`) |
| El Bolivar Annex | B3/C3 | 13.0, -9.6 | 2F (`3.4 m`), sky-blue facade, `"EL BOLIVAR"` signage & carved stone sign (`6.2, -6.2`) |
| Grand Hotel | C4/D4 | 21.6, 11.0 | 2F (`3.4 m`), columned 1F lobby, patterned-tile 2F lounge & red loveseat, twin balconies, `"HABANA"` roof sign, S&D B |
| East Alley & Curve | C4/D4 | 31.4, 9.6 | 5.3 m cobbled lane, olive military truck, `"REVOLUCION"` wall & curved modernist tower |
| SW Café & Oriente | D2/D3 | -11.5, 22.6 | Café west (1F), Oriente Theater/Bank east (2F, checkered 1F floor, vertical marquee & canopy, AA gun & dumpster south) |
| SW Fountain Plaza | D1/E1 | -35.5, 37.4 | lower coastal terrace (`y = -0.8`), 4-step octagonal fountain & flagpole, arched colonnades, Malecón arch & gazebo, Dom C |
| South Colonial Row | E2 | -14.2, 44.4 | walk-through peach shop along south perimeter |
| South Sniper House | E3 | 8.2, 47.3 | 2F (`3.4 m`), mint-green facade, north balcony (`7.2, 41.3`) |

## Spawns, Objectives & Budgets

- **Geometry & lighting**: 869 brushes (`< 1050`), 134 decals, 70 props, 34 lights (`<= 40`), 0 unresolved depth fights (`maxLevel = 2`), 0 movement traps.
- **TDM**: 10 Team 0 (Op 40) spawns in North Spawn Yard / NE Courtyard; 10 Team 1 (Tropas) spawns across Lower SW Fountain Plaza (`y = -0.8`) and South Boulevard (`y = 0`).
- **FFA**: 18 spawns across all courtyards, alleys, raised terracotta patio (`y = 0.45`), lower fountain plaza (`y = -0.8`), and second-floor vantage points.
- **Domination**: `A` North Spawn Yard (`9.6, 0, -37.4`), `B` Main Boulevard (`1.9, 0, -2.4`), `C` Lower SW Fountain Plaza (`-30.2, -0.8, 34.6`).
- **Search & Destroy**: 8 attackers at North Spawn Yard, 8 defenders at SW Fountain Plaza / South Boulevard; Site `A` on the West Courtyard raised terracotta patio (`-19.2, 0.45, 10.1`), Site `B` in the Grand Hotel south lobby (`19.7, 0, 16.8`).
- **Headquarters**: 8 rotating HQs (`hq1`..`hq8`, radius 2.8–3.2 m).
- **Lighting presets**: `noon` (`Havana Afternoon`, default) and `sunset` (`Malecón Sunset`).
