# Lockgate (original): layout reference

`src/shared/maps/lockgate.ts`, textures in `src/client/render/recipes/lockgate.ts`. Lockgate is an
original map, not a recreation. It is a small 6v6 arena round a drained canal lock in an old brick
dockside, under an overcast sky or at night.

## Coordinates and scale

- Metres. x runs east, z runs south, and the origin is the middle of the lock gate.
- **Play space:** x -32 to 32 and z -24 to 24 (64 x 48 m), about the size of the smaller arenas.
  Sprinting, you get from spawn to the gate in about 4 s.
- **Symmetry:** point-symmetric. The west bank is built once and turned half round the centre
  (MapKit `rot180`) to make the east bank. Team 0 spawns west, team 1 east.
- **Heights:**
  - quay level 0
  - canal floor -2.5
  - warehouse upper floor 3.6, eaves 7
  - hut roof 2.7

## The layout in words

A drained **canal** runs north to south through the middle. It is 8 m wide (x -4 to 4) and 2.5 m deep.

- The **lock gate** at z -0.7 to 0.7 is the only crossing at quay level in the centre. It is a narrow
  timber walk with rails, and you are exposed on it from both banks.
- **Footbridges** cross north (z -13 to -11) and south (z 11 to 13).
- **Steps** cut into each canal wall lead down into the chambers, so the canal floor is a sunken lane
  of its own. It holds mud, grilles and a stranded narrowboat in each chamber.

Each bank has:

- **The warehouse** (west: x -22 to -9, z -20 to -6), two storeys of brick.
  - A loading door opens onto the quay, and a hoist door upstairs looks across the canal.
  - Stairs inside along the north wall climb to the upper floor.
  - The upper floor is the power position for the north footbridge and the gate.
- **The yard** (south-west): stacked containers and the **lock-keeper's hut** (x -15 to -9.5,
  z 13 to 18.5). Outside steps on its west side climb to its flat roof at 2.7 m, which looks over the
  south bridge.
- **The back street** behind the warehouse: brick boundary walls and the gasholder skyline
  (backdrop only).

## Lanes

1. **North:** past the warehouse front, over the north footbridge and into the enemy warehouse's
   hoist-door sightline.
2. **Centre:** the lock gate, either at quay level or under it along the canal floor.
3. **South:** from the yard over the containers, across the south bridge, with the hut roof watching.

## Callouts

| Callout | Where |
| --- | --- |
| Gate | the lock gate, centre (0, 0) |
| Canal / Chamber N / Chamber S | the canal floor north or south of the gate |
| North Bridge / South Bridge | footbridges at z ±12 |
| Warehouse / Hoist | west warehouse ground floor / upper floor with the hoist door (east side mirrored) |
| Yard / Containers | south-west container yard (north-east on the far side) |
| Hut / Hut Roof | lock-keeper's hut and its roof |
| Quay | the cobbled strip along each canal edge |

## Objectives

- **Domination:** A (-19, 0, 6.5) in the west yard; B (0, 0, 0) on the gate; C (19, 0, -6.5) in the
  east yard.
- **Search and Destroy:** team 1 defends. A (13.5, 0, 12) is by the east hut, and B (18.4, 0, -4.4)
  is outside the east warehouse.
- **Headquarters:** 8 sites: both warehouse fronts, both upper floors, both outer yards, and the
  north-west and south-east ends of the quay.
- **Times:** `overcast` (default) and `night` (lamps and street lights on).
