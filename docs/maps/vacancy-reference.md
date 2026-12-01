# Vacancy (original): layout reference

`src/shared/maps/vacancy.ts`, textures in `src/client/render/recipes/vacancy.ts`. Vacancy is an
original map, not a recreation. It is a medium three-lane map round a roadside desert motel, at dusk
or at noon.

## Coordinates and scale

- Metres. x runs east, z runs south, and the origin is the centre of the parking lot, just north of
  the camper.
- **Play space:** x -38 to 38 and z -28 to 28 (76 x 56 m).
- **Symmetry:** mirror-symmetric across x = 0 (MapKit `mirrorX`). Team 0 spawns in the west lot, team 1
  in the east lot.
- **Heights:**
  - ground 0
  - pool floor -1.6
  - motel upper floor 3.2, roof 6.2
  - diner and trading-post roofs 3.6

## The layout in words

### North lane: the motel

The two-storey motel runs along the north edge (x -20 to 20, z -25 to -17).

- **Ground floor:** the rooms open onto the covered walk.
- **Upper floor:** the rooms open onto the **balcony**, a walkway with a chain-link railing (z -17
  to -15).
- **Stairs:** open stairs at each end (x ±20 to ±25.6) climb to the balcony.
- **Knocked-through walls:** some party walls are knocked through, so the upper floor is a lane of
  its own, room to room across the middle. At ground level the wall at x ±14 is open. Upstairs the
  walls at x ±8 and x ±2 are open.
- **The breezeway** under the middle room (x -2 to 2) joins the parking lot to the **back alley**
  behind the block wall.

### Middle lane: the lot and the pool

- **The parking lot** has painted bays and parked cars.
- **The drained pool** (x -7 to 7, z -6 to 2) has its floor at -1.6, with ramps down at both ends
  (x ±4 to ±7). It is the low route across the middle and the B flag.
- **The pole sign** ("Desert Star Motel" with VACANCY neon) stands south of the pool.
- **The broken-down camper** sits centre-south, between the diner and the trading post, and blocks the
  long sightline from one to the other.

### South lane: the diner and the trading post

- **The buildings:** the diner (west, x -24 to -10, z 10 to 20) and the trading post (east, mirrored)
  share one shell, dressed differently. Each is one storey with a counter or shelving inside and doors
  on three sides.
- **The roofs** are climbed by outside stairs on the outer wall. A parapet runs round each roof, with
  a gap at the stair head.
- **Highway strip:** a dirt strip along the highway behind the buildings, with cacti and a billboard.
- **Gas island:** one in each spawn lot, with pumps under a canopy.

## Lanes

1. **North:** the motel, at ground level along the covered walk or upstairs room to room. The
   breezeway and back alley give a flank behind it.
2. **Middle:** the open lot and the pool trench, under the sign.
3. **South:** diner to trading post via the camper, with both roofs watching the lot.

## Callouts

| Callout | Where |
| --- | --- |
| Rooms / Upstairs | motel ground floor / upper floor |
| Balcony | the upper walkway |
| Breezeway | the passage under the middle room |
| Alley | behind the motel, north edge |
| Pool / Deep End | the drained pool |
| Sign | the pole sign south of the pool |
| Camper | the broken-down camper, centre-south |
| Diner / Diner Roof | south-west building (team 0 side) |
| Store / Store Roof | trading post, south-east (team 1 side) |
| Pumps | the gas island in each spawn lot |

## Objectives

- **Domination:** A (-27, 0, -4) in the west lot; B (0, -1.6, -2) in the pool; C (27, 0, -4) in the
  east lot.
- **Search and Destroy:** team 1 defends. A (11, 3.2, -21.5) is in the east upstairs rooms, and
  B (16.5, 0, 14) is inside the trading post.
- **Headquarters:** 9 sites: the breezeway, both upstairs wings, inside the diner and inside the
  trading post, the highway strip, both inner lots and the back alley.
- **Times:** `dusk` (default: the walkway lights, room lights and neon are on) and `noon`.
