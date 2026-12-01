/** Bounding an exploding car or barrel (`Explosive`) from the pieces a map kit added for it. */
import type { Vec3 } from '../math';
import type { Brush, Explosive, Prop } from './types';

/** One `Explosive` bounding these brushes and cylinder props, or null when there are none. */
export function explosiveOf(kind: Explosive['kind'], brushes: readonly Brush[], props: readonly Prop[]): Explosive | null {
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  const grow = (lo: Vec3, hi: Vec3) => {
    min.x = Math.min(min.x, lo.x);
    min.y = Math.min(min.y, lo.y);
    min.z = Math.min(min.z, lo.z);
    max.x = Math.max(max.x, hi.x);
    max.y = Math.max(max.y, hi.y);
    max.z = Math.max(max.z, hi.z);
  };
  for (const b of brushes) grow(b.min, b.max);
  for (const p of props) {
    if (p.kind !== 'cylinder') continue;
    const ax = p.axis ?? 'y';
    const e = (a: 'x' | 'y' | 'z') => (ax === a ? p.len / 2 : p.r);
    grow({ x: p.x - e('x'), y: p.y - e('y'), z: p.z - e('z') }, { x: p.x + e('x'), y: p.y + e('y'), z: p.z + e('z') });
  }
  return min.x <= max.x ? { kind, min, max } : null;
}
