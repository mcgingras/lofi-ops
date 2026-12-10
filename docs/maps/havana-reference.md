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
- BO1 Bird's Eye View screenshot (`Bird's Eye View Havana BO.png`): confirms the Caribbean Sea /
  Malecón seawall off the south-west Fountain Plaza, the tall modernist white hotel tower in the
  south-east, cream/yellow Grand Hotel balconies, terracotta-trimmed west buildings, overhead Cuban
  bunting pennants, parked 1950s white sedans and the olive military truck at the south bend.
- BO1 loading screen (`Bare Load Screen Havana BO.jpg`): confirms the carved stone **"El Bolivar"**
  street sign in front of the sky-blue colonial building with wrought-iron balcony, the cream hotel
  and "HOTEL" tower beyond, palm tree and coral-plaster archways on the west sidewalk, wooden
  utility poles with fiesta bunting, and classic 1950s Cuban sedans along the avenue.

None of these copyrighted Activision images were copied into the repository.

## Scale

On the 512 px BO1 colour overhead, the parked 1950s American/Cuban sedans along the Main Boulevard
measure ~19 × 8 px (a 1950s Bel Air / Cadillac is ~4.6–5.0 m × 1.9 m, i.e. ~4.1 px/m), and the
main street between facades spans ~58–64 px (~14–15 m curb-to-curb plus sidewalks). We use
`HAVANA_SCALE = 0.24` m/px (`4.17 px/m`) anchored at pixel `(244, 248)`:

- Playable outline span: **85.92 m (E–W) × 108.48 m (N–S)**, playable floor area **5,805 m²**.
- Main Boulevard width: ~14–17 m between facades (matching the wide colonial avenue in the loading
  screen).
- Grand Hotel ("El Bolivar") footprint: 14.4 × 24.96 m; La Cantina main block: 12.96 × 16.32 m;
  North and South Sniper Houses: ~9.6–11.5 × 10.56 m.
- Classic 1950s sedans: 4.6 × 1.85 m; North Barricade Bus: 7.6 × 2.3 m; Military Truck: 5.8 × 2.2 m.
- Second-floor height: `3.4 m` (`roof1 = 3.8 m`, `roof2 = 7.0 m`); doorways `1.8–2.8 m` wide,
  `2.5–2.6 m` tall; staircases `>= 1.9 m` wide with run `>= 1.5 × rise`.

## Layout in words

An elongated north-south Cuban colonial street grid anchored by a sweeping central boulevard, with
paired sniper houses at the north and south ends, two-storey opposing balcony buildings across the
middle, cobbled flanking alleys on both sides, and a sunlit seafront fountain plaza on the
south-west corner overlooking the Malecón.

- **Main Boulevard (centre lane).** Runs north-south from the North Sniper House (A3) past the
  North Barricade Bus, the carved "El Bolivar" stone sign, Domination B, and parked 1950s turquoise
  and cream sedans down to the olive military truck and South Sniper House (E3). Wooden utility
  poles carry red/white/blue Cuban fiesta bunting high across the street.
- **North End (Op 40 spawn).** The two-storey coral/cream **North Sniper House** (A3) caps the
  avenue with an exterior west staircase up to its south sniper balcony. East of the angled bus
  barricade sits the **North Spawn Yard** (Domination A), a shaded colonnade pavilion (A4), a
  parked sky-blue sedan, the **NE Courtyard** with its circular palm planter (B4), and the
  two-storey ochre **NE Barracks** ("Viva Fidel" graffiti on its boulevard wall).
- **West Lane (La Cantina & West Courtyard).** Behind the peach **NW Corner Shop** (A2), a cobbled
  **West Back Alley** leads past a shaded café patio with bistro tables into the **West Courtyard**
  (C2, circular stone palm planter, S&D A). Between the alley and the boulevard stands two-storey
  turquoise **La Cantina** (bar counter and "Quimbara" radio on the ground floor, wrought-iron east
  balcony on the second floor duelling the Grand Hotel) and the single-storey terracotta **Cigar
  Shop** (C2/C3).
- **East Lane (El Bolivar Annex, Grand Hotel & East Alley).** South of NE Barracks stands the
  sky-blue two-storey **El Bolivar Annex** (B3/C3) with its wrought-iron balcony behind the carved
  stone "El Bolivar" sign. Across the cross-alley rises the iconic two-storey cream/yellow **Grand
  Hotel** (C4/D4, S&D B in the south lobby) with twin interior staircases and twin cantilevered
  wrought-iron balconies overhanging the boulevard. Behind it runs the 5.3 m wide cobbled **East
  Alley**.
- **South End (Fountain Plaza & Tropas spawn).** The two-part **SW Café & Bank** (D2/D3, 2nd floor
  on the east Bank wing) separates the West Courtyard from the **Fountain Plaza** road (parked
  coral sedan). West opens into the sunlit **Malecón Fountain Plaza** (D1/E1) with its octagonal
  tiered stone fountain (`0.65 m` jumpable rim), royal palms, Caribbean Sea vista, and Domination
  C. Along the south edge sit the walk-through **South Colonial Row** (E2) and the two-storey
  mint-green **South Sniper House** (E3) facing north up the boulevard.

## Callouts (approximate centres, world metres)

| callout | grid | x, z | notes |
|---|---|---|---|
| North Sniper House | A3 | -1.9, -49.9 | 2F (`3.4 m`), exterior west stairs, south balcony (`z = -43.7`) |
| North Spawn Yard | A3/A4 | 9.6, -37.4 | Op 40 (team 0) spawn, Domination A (`9.6, -37.4`), bus barricade (`-1.0, -33.6`) |
| NE Courtyard | B4 | 33.1, -18.7 | circular palm planter (`33.1, -18.7`), colonnade north, HQ 5 |
| NE Barracks | B3/B4 | 12.5, -25.2 | 2F (`3.4 m`), east annex, "Viva Fidel" graffiti on west wall |
| NW Corner Shop | A2/B2 | -15.6, -31.9 | single-storey peach shop framing west flank entry |
| West Back Alley | B2/C2 | -28.3, -12.5 | cobbled flank lane, café patio & awning (`-27.8, 1.4`) |
| La Cantina | B2/C2 | -14.6, -4.8 | 2F (`3.4 m`), bar + radio 1F, east wrought-iron balcony (`-7.2, -7.7`) |
| West Courtyard | C2 | -16.3, 10.1 | circular palm planter (`-16.3, 10.1`), S&D A (`-16.3, 5.8`), HQ 6 |
| Cigar Shop | C2/C3 | -6.2, 9.8 | single-storey terracotta shop between West Courtyard & boulevard |
| Main Boulevard | A3..E3 | 1.9, -2.4 | Domination B (`1.9, -2.4`), turquoise (`2.9, -12.0`) & cream (`2.9, 13.0`) sedans |
| El Bolivar Annex | B3/C3 | 13.0, -9.6 | 2F (`3.4 m`), sky-blue facade, west balcony, "EL BOLIVAR" sign (`6.2, -6.2`) |
| Grand Hotel | C4/D4 | 21.6, 11.0 | 2F (`3.4 m`), twin stairs, twin west balconies (`13.4, 6.7` & `13.4, 15.4`), S&D B (`19.7, 16.8`) |
| East Alley | C4/D4 | 31.4, 9.6 | 5.3 m cobbled lane behind Grand Hotel |
| SW Café & Bank | D2/D3 | -11.5, 22.6 | Café west (1F), Bank east (2F `3.4 m` at `-6.7, 23.0`) |
| SW Fountain Plaza | D1/E1 | -35.5, 37.4 | octagonal stone fountain (`-35.5, 37.4`), Malecón sea view, Domination C (`-26.9, 34.6`), Tropas spawn |
| South Colonial Row | E2 | -14.4, 44.4 | walk-through peach/yellow shop along south perimeter |
| South Sniper House | E3 | 8.2, 47.3 | 2F (`3.4 m`), mint-green facade, north balcony (`7.2, 41.3`) |

## Key distances

- Nearest Team 0 to Team 1 spawn: **68.2 m** straight line (North Spawn Yard to SW Fountain Plaza / South Boulevard).
- North Sniper Balcony to South Sniper Balcony: **~86 m** straight down the Main Boulevard.
- Domination A to nearest Team 0 spawn: **4.3 m** (Team 1: 74.2 m).
- Domination B to nearest Team 0 / Team 1 spawns: **34.7 m / 38.4 m** (within **9.5%**).
- Domination C to nearest Team 1 spawn: **2.0 m** (Team 0: 77.4 m).
- S&D Site A (West Courtyard) from nearest attacker spawn: **47.3 m**; Site B (Grand Hotel): **50.9 m**.
- Cantina 2F Balcony to Grand Hotel 2F North Balcony across B: **~25 m**.

## Sightlines

- **North Sniper Balcony (`-1.9, 5.05, -44.2`) → Domination B (`1.9, 1.65, -2.4`) → South Sniper Balcony (`7.2, 5.05, 41.8`)**: clear end-to-end boulevard sniper lane (high-elevation duel), while the North Barricade Bus and vehicles break direct ground-level spawn-to-spawn sightlines.
- **La Cantina 2F Balcony (`-7.2, 5.05, -7.7`) ↔ Grand Hotel 2F Balconies (`13.4, 5.05, 6.7`)**: unobstructed cross-street second-floor duel overlooking Domination B and the "El Bolivar" sign.
- **Team 0 Spawn ↔ Team 1 Spawn**: completely blocked by the North Barricade Bus, NE Barracks, Grand Hotel, and SW Bank.

## Spawns and objectives

- **TDM**: 10 Team 0 (Op 40) spawns across the North Spawn Yard and NE Courtyard; 10 Team 1 (Tropas) spawns across the SW Fountain Plaza and South Boulevard bend.
- **FFA**: 18 spawns spanning every courtyard, alley, building interior, and second-floor vantage point.
- **Domination**: `A` in the North Spawn Courtyard (`9.6, 0, -37.4`, radius 3), `B` at the heart of the Main Boulevard (`1.9, 0, -2.4`, radius 3), `C` on the SW Fountain Plaza (`-26.9, 0, 34.6`, radius 3).
- **Search & Destroy**: 8 attackers at the North Spawn Yard, 8 defenders at the SW Fountain Plaza / South Boulevard; Site `A` in the West Courtyard beside La Cantina (`-16.3, 0, 5.8`, radius 1.6), Site `B` in the Grand Hotel south lobby (`19.7, 0, 16.8`, radius 1.6).
- **Headquarters**: 8 rotating HQs (`hq1`..`hq8`, radius 2.8–3.2 m) across the Main Boulevard, SW Fountain Plaza, Grand Hotel Lobby, La Cantina Bar, NE Courtyard, West Courtyard, North Barricade Yard, and South Boulevard Bend.

## What is approximate

- The slightly curved colonial street grid and angled south-east buildings from the BO1 overhead are rectified to axis-aligned blocks so collision, stair runs, doorways, and perimeter clips stay clean with zero narrow trap wedges.
- Vehicles (1950s sedans, North Barricade Bus, SE Military Truck) are axis-aligned multi-box silhouettes matching their traced boulevard positions.
- Second-floor elevations are standardised to `3.4 m` across all six two-storey buildings (`roof2 = 7.0 m`), and fountain/planter rims are capped at `0.65 m` so players can vault cleanly in and out from any angle.
- Two lighting presets are included: `noon` (default, bright Caribbean afternoon) and `sunset` (golden-hour Malecón dusk with glowing street lanterns).
