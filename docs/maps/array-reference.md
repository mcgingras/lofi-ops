# Array (Black Ops, 2010): layout reference

What `src/shared/maps/array.ts` is built from. Coordinates are our metres: +x east, +z south
(north is up on every overhead here and in the game's minimap), y up. The origin `(0, 0)` sits at
overhead pixel `(236, 246)`, the hub of the giant central parabolic radar dish (the Roundhouse
centre sits at `(-0.5, 0)`). Yaw 0 faces north (`-z`).

## Sources

- Call of Duty Wiki, Array: https://callofduty.fandom.com/wiki/Array — Soviet listening and
  numbers-broadcast relay station on Mount Yamantau (1968, Black Ops vs. Spetsnaz, console id
  `mp_array`, linked to the single-player mission *WMD*). Facts used: medium-large snow-covered
  landscape with mostly level terrain centred around the giant parabolic relay dish and surrounding
  buildings; north sniper watchtower flanked by vegetated pine cover on its left; bunk-bed barracks
  room with a wall power box; power pylon and lines north of the compound.
- BO1 colour overhead with an A1..E5 grid (Prima-guide style), 512 px (`Map_Array_BO.png`).
- BO1 in-game minimap, 512 px (`Array_minimap_BO.png`).
- BO1 bird's-eye overview (`Overview_Array_BO.png`, looking south-southwest from the northern power
  pylon over the A2/B2 rocky ridge, roofless B3 formwork building, octagonal Roundhouse + half-plated
  parabolic dish + elevator shaft, red-brick ribbed-roof Barracks, twin C1 fuel tanks, secondary
  radar dish and D2 tracked crawler crane).
- BO1 loading screen (`Bare_Load_Screen_Array_BO.jpg`, looking west across the East Yard between the
  two sloped concrete Bunker Garages past the yellow tracked Snowcat, twin horizontal grey fuel
  tanks, red/white lattice radio mast and red-brick Barracks up to the colossal parabolic dish).

None of these Activision images are freely licensed, so none were copied into the repository.

## Scale

On the 512 px BO1 overhead (`Map_Array_BO.png`), the twin vertical fuel storage tanks in C1 measure
~24 px across (6.5 m diameter at `0.27 m/px`), the central Roundhouse base spans ~70 px (~19 m),
the giant overhead parabolic dish ring spans ~110–130 px (~28–35 m), the C3/C4 Barracks measures
~56 × 34 px (~15.1 × 9.2 m), and the winding snow roads measure ~17–20 px (~4.6–5.4 m).

We use **`ARRAY_SCALE = 0.27` m per pixel** (`3.70 px/m`) on the 512 px overhead, with pixel-to-world
helpers `px(x) = (x - 236) * 0.27` and `pz(y) = (y - 246) * 0.27`.

Cross-checks at `0.27 m/px`:
- Playable outline (`ARRAY_OUTLINE`, 58 vertices): **121.5 m east–west** (`x = -52.4 .. 69.1`) ×
  **101.5 m north–south** (`z = -47.5 .. 54.0`).
- Roundhouse ground hall: `18.0 × 18.0 m`; upper sniper deck at `y = 3.8 m`; parabolic dish diameter
  `~28 m` spanning `y = 14.5 .. 28.5 m` overhead.
- Operations Building (B2): `16.0 × 9.5 m`, two storeys (`y = 0` and `y = 3.8 m`, roof `7.4 m`).
- Red-Brick Barracks (C3/C4): `16.0 × 9.2 m`, height `4.6 m`.
- Team 0 (SW Spawn Road) to Team 1 (East Yard): `83.1 m` minimum straight-line separation (~13–15 s
  sprinting end to end).

## Layout in words

An irregular snowy Soviet mountain relay complex wrapped around a monumental central parabolic radar
dish. Wide snow-packed roads loop around the centre, creating long sniper sightlines broken up by
clusters of industrial buildings, bunkers, fuel tanks, and pine groves:

- **Centre (Roundhouse & Giant Parabolic Dish).** The ground-floor concrete Roundhouse (`-9.5..8.5,
  -9.0..9.0`) houses four structural piers lined with Soviet numbers-broadcast tape racks (`СВЯЗЬ`)
  and tactical consoles around Domination B (`-0.5, 0, 0`), with wide doorways on all four cardinal
  sides. Two wide steel staircases — one climbing the east wall, the other climbing the south wall of
  the attached SW Control Annex (`-18.5..-9.5, 9.0..17.0`) across a deck bridge — reach the
  wrap-around sniper deck at `y = 3.8 m`, encircling the concrete drum pedestal (`r = 4.3 m`,
  `y = 3.8..8.6 m`) and tall elevator shaft. Overhead (`y = 14.5..28.5 m`) rises the colossal
  half-plated parabolic dish with alternating white/red-trimmed panels and open steel lattice truss
  bays topped by a tripod feed horn and blinking red beacon.
- **North-West (Operations, Rocky Ridge & Guard Cabins).** The two-storey teal-siding Operations /
  Broadcast Building (`-20.5..-4.5, -24.5..-15.0`) sits tucked south of the impassable snow-capped
  A2/B2 rocky mountain ridge (`-18.9..-3.2, -41.6..-28.6`). Interior stairs climb to the second
  storey (`y = 3.8 m`), whose windows and south sniper balcony (`-11.2..-5.8, -15.0..-13.0`) command
  the northern road and Roundhouse plaza. Two wooden Guard Cabins (`-31.2..-26.0, -34.2..-23.2`)
  anchor the NW flank.
- **North (Watchtower Compound & Power Pylon).** At the northernmost tip (A3, `9.8..20.4, -46.8..-38.4`)
  stands the Sniper Watchtower (`13.0..17.2, -45.4..-41.2`, platform `y = 4.4 m`) reached via a
  straight wide steel staircase from the south, with sandbag parapet cover, a canopy roof, and an
  open drop ledge on the east. Snowy pines west of the compound provide counter-sniping concealment;
  beyond the north fence rises the 26 m steel transmission pylon and overhead power cables.
- **East Half (Unfinished Building, L-Office, Barracks & Bunkers).** North-east of the Roundhouse
  sits the roofless concrete-and-formwork Unfinished Building (`9.5..23.5, -21.5..-14.5`). South-east
  of it sit the C4 L-Office (`25.0..33.0, -9.5..-2.5`) beside the 18 m red/white lattice Radio Mast,
  and the long Red-Brick Barracks (`18.0..34.0, 6.0..15.2`) with its distinctive snow-striped ribbed
  metal roof, interior bunks, and wall power box (S&D B). Two concrete vehicle Bunkers (`B4` at
  `32.5..45.0, -19.5..-12.5` and `C5` at `40.5..48.5, 2.0..14.8`) frame the paved East Yard holding
  the yellow tracked Snowcat, twin horizontal grey fuel tanks, Domination C, and Team 1 (Spetsnaz)
  spawns.
- **West & South-West (Ruins, Fuel Tanks, Secondary Dish & Crawler Crane).** West of the Roundhouse
  lies the roofless bombed-out Concrete Ruin (`-38.0..-26.0, -7.0..1.0`), Domination A (`-31.0, 5.0`),
  the twin cylindrical C1 Fuel Tanks (`-40.5, 8.2` and `-40.5, 17.6`, linked by an overhead transfer
  pipe), the tilted Secondary Parabolic Dish (`-26.5, 16.5`), and the yellow tracked Crawler Crane
  (`-23.5, 32.6`) with its angled lattice boom flanking the Team 0 (Black Ops) South-West Spawn Road.

## Callouts (approximate centres, metres)

| Callout | Overhead Grid | World `x, z` (m) | Notes |
|---|---|---|---|
| Roundhouse & Dish | C2–C3 | `-0.5, 0.0` | Ground hall (Dom B, HQ1), sniper deck `y = 3.8`, dish `y = 14.5..28.5` |
| SW Control Annex | C2–D2 | `-14.0, 13.0` | Roof flush with Radar Deck (`y = 3.8`), south stairs, HQ8 |
| Operations Building | B2 | `-12.5, -19.8` | Two storeys (`y = 0 / 3.8`), south sniper balcony, HQ2 |
| A2/B2 Rocky Ridge | A2–B2 | `-11.0, -35.0` | Impassable snow-capped granite outcrop behind Operations |
| Guard Cabins | A2–B1 | `-28.6, -28.7` | Twin wooden NW flank cabins |
| North Watchtower | A3 | `15.1, -43.3` | Elevated sniper platform (`y = 4.4`), south stairs, HQ7, pylon north |
| Unfinished Building | B3 | `16.5, -18.0` | Roofless timber-formwork concrete hull, HQ4 |
| L-Office & Radio Mast | C4 | `29.0, -6.0` | Comms workshop; 18 m red/white mast at `(22.3, -2.5)` |
| Red-Brick Barracks | C3–C4 | `26.0, 10.6` | Ribbed snow roof, bunks & power box, S&D B, HQ3 |
| NE Bunker Garage | B4 | `38.8, -16.0` | Open south vehicle bay, chimney stack, HQ6 |
| East Bunker Garage | C4–C5 | `44.5, 8.4` | Open north & west bays flanking East Plaza |
| East Yard (Snowcat) | B5–C5 | `53.0, -3.5` | Team 1 (Spetsnaz) spawn; Snowcat at `(44.5, -4.5)`, Dom C at `(37.2, 9.2)` |
| Concrete Ruins | C1–C2 | `-32.0, -3.0` | Roofless bombed-out ruin, HQ5 |
| Twin Fuel Tanks | C1 | `-40.5, 12.9` | Two `r = 3.0 m` vertical tanks (`z = 8.2, 17.6`), Dom A at `(-31.0, 5.0)` |
| Secondary Dish | C2–D2 | `-26.5, 16.5` | Tilted parabolic dish on concrete plinth |
| Crawler Crane | D2 | `-23.5, 32.6` | Yellow tracked crane with rising NE lattice boom |
| SW Spawn Road | D1–E2 | `-30.0, 41.5` | Team 0 (Black Ops) spawn yard & snow pine grove |

## Key distances

- Team 0 (SW Spawn Road) to Team 1 (East Yard): `83.1 m` minimum straight-line separation across the
  map (~`100 m` along the snow roads).
- Domination A `(-31.0, 5.0)`: `27.5 m` from nearest Team 0 spawn vs. `79.9 m` from Team 1.
- Domination B `(-0.5, 0.0)`: `44.7 m` from nearest Team 0 spawn vs. `49.1 m` from nearest Team 1
  spawn (**8.9% difference**, balanced within 15%).
- Domination C `(37.2, 9.2)`: `16.3 m` from nearest Team 1 spawn vs. `67.6 m` from Team 0.
- S&D Site A `(2.0, -21.5)` is `66.0 m` from nearest Attacker; Site B `(26.0, 10.6)` is `60.6 m`
  from nearest Attacker.

## Sightlines

- **Spawn separation:** Team 0 (SW Yard) and Team 1 (East Yard) have zero direct line of sight (the
  Roundhouse, SW Control Annex, and Barracks block the diagonal completely).
- **North Watchtower (`y = 4.4`):** commands the northern snowfield and road toward Operations and
  the Unfinished Building, countered by the pine grove at `(2.5..7.2, -39.5..-34.2)`.
- **Operations 2F Balcony (`y = 3.8`):** looks straight across the north road onto the Roundhouse
  upper deck and into the northern yard.
- **Roundhouse Sniper Deck (`y = 3.8`):** 360-degree elevated sightlines into the West Lane,
  East Courtyard, North Road, and SW Annex approaches, broken by the central `r = 4.3 m` pedestal
  drum and rooftop HVAC units.
- **Red-Brick Barracks:** cleanly separates the south-east flank from the central courtyard.

## Spawns and objectives (as placed)

- **TDM:** 10 Team 0 (Black Ops) spawns on the SW Spawn Road (D1–E2) and 10 Team 1 (Spetsnaz) spawns
  in the East Yard (B4–C5), all spaced `> 2.5 m` apart.
- **FFA:** 18 spawns distributed across every outer lane, building interior, and elevated vantage
  (Radar Deck, Operations 2F, North Watchtower).
- **Domination:** `A` (`-31.0, 5.0`, r=3) west yard between Ruins and Twin Fuel Tanks; `B`
  (`-0.5, 0.0`, r=3) inside the central Roundhouse under the giant dish; `C` (`37.2, 9.2`, r=3) in
  the east courtyard between Barracks and East Bunker.
- **Search & Destroy:** 8 Attackers (SW Yard) vs. 8 Defenders (East Yard); Site `A` (`2.0, -21.5`,
  r=1.6) in the north plaza between Operations and the Unfinished Building; Site `B` (`26.0, 10.6`,
  r=1.6) inside the Red-Brick Barracks.
- **Headquarters:** 8 sites (`hq1..hq8`, r=2.6–3.0) rotating through Roundhouse, Operations,
  Barracks, Unfinished Building, Concrete Ruins, NE Bunker, North Watchtower compound, and SW Annex.

## What is approximate

- The Roundhouse ground footprint and the angled east buildings (Unfinished Building, Barracks,
  Bunkers) are built axis-aligned on their exact traced pixel centres to keep wall corners crisp,
  z-fight-free (`maxLevel = 1`), and completely free of rotated-slice collision pockets.
- The North Sniper Watchtower climb uses a straight wide steel staircase (rather than a vertical
  ladder, since movement has no ladders), and the giant parabolic dish overhead is rendered from
  stepped radial panels and open truss bays (`collide: false`) high above player reach.
- Distant scenery beyond the mountain perimeter fence (outer pine groves, Mount Yamantau ridge
  backdrop cards, and the northern transmission pylon) is render-only.
