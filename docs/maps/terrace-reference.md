# Terrace (original): layout reference

`src/shared/maps/terrace.ts`, textures in `src/client/render/recipes/terrace.ts`. Terrace is an
original map, not a recreation. It is a medium map built for verticality: a whitewashed village on a
hill over the sea, in three levels, with a bell tower on top and a tunnel under it all.

## Coordinates and scale

- Metres. x runs east, z runs south, and the origin is the centre of the bell tower.
- **Play space:** x -40 to 40 and z -26 to 26 (80 x 52 m).
- **Symmetry:** point-symmetric. The west half is built once and turned half round the centre (MapKit
  `rot180`). The plaza blocks, the tower and the cistern are built once. Team 0 spawns on the west
  low terrace, team 1 on the east.
- **Heights:**

  | Level | Height |
  | --- | --- |
  | Low terraces and tunnel floor | 0 |
  | Tunnel ceiling | 2.6 |
  | Middle terraces (L1) | 3 |
  | Plaza (L2) | 6 |
  | Belfry | 9 |
  | Café roofs | 9.2 |

## The layout in words

### Low terrace (x -40 to -22, y 0): spawn

- **The low house** (x -32 to -25, z -16 to -10) has two storeys. Stairs inside climb to an upper
  door, which crosses a **footbridge** onto the middle terrace.
- Also here: a storehouse and olive trees.

### Middle terrace (x -22 to -10, y 3)

- Retaining walls hold it on both sides.
- **Ways up from the low terrace:**
  - the **grand stairs** (z 6 to 9);
  - the house footbridge;
  - the **switchback road** along the north edge (on the east half it runs along the south edge).
- **Ways up to the plaza:**
  - stairs at z -10 to -7;
  - the road's upper ramp.
- **The terrace house** (x -18 to -10, z 12 to 20) is built against the plaza wall. Its flat roof is
  level with the plaza.

### Plaza (x -10 to 10, y 6): the hilltop square

- **The bell tower** (x -4 to 4) has arched doors west and east.
  - Stairs along the north wall climb to the **belfry** at 9, which has openings on all four sides
    and sees most of the map.
  - In the belfry, an iron railing guards the stairwell and the bell hangs overhead.
- **A café** stands on each side (west: x -8.5 to -2.5, z 12 to 19). Outside stairs climb to its roof
  at 9.2, the only spot level with the belfry.
- Also here: market stalls, a well, planters and lamps.

### Under it all (y 0)

- **The tunnel** (z -2 to 2) runs straight through the hill from one low terrace to the other.
- Under the tower it opens into the **cistern** (x -5 to 5, z -5 to 5).
- It is the fast, dark route across the map, and the only one that avoids the belfry's sightlines.

## Lanes

1. **Low:** the tunnel and cistern, spawn to spawn.
2. **Middle:** across the middle terraces and the plaza edge, by the stairs and the road.
3. **High:** the plaza, the tower and the café roofs, which control every level below.

## Callouts

| Callout | Where |
| --- | --- |
| Tunnel / Cistern | the passage under the hill / the chamber under the tower |
| Grand Stairs | stairs from the low terrace to the middle terrace |
| Bridge House | the low house and its footbridge |
| Road | the switchback along the outer edge |
| Terrace | the middle terrace (A west, C east) |
| Roof House | the house whose roof is level with the plaza |
| Plaza | the hilltop square |
| Tower / Belfry | the bell tower / its top floor |
| Café / Café Roof | the café on each side of the plaza |
| Well / Market | the well and stalls on the plaza |

## Objectives

- **Domination:** A (-16, 3, -3) on the west middle terrace above the tunnel; B (0, 6, 0) at the foot
  of the tower; C (16, 3, 3) on the east middle terrace.
- **Search and Destroy:** team 1 defends. A (15.8, 3, -14.4) is on the east middle terrace, and
  B (5.5, 6, -15) is on the north side of the plaza.
- **Headquarters:** 10 sites: the cistern, both middle terraces, the outer corners of both middle
  terraces, the belfry, both bridge-house yards, and the north and south edges of the plaza.
- **Times:** `noon` (default) and `golden`.
