/**
 * Iron sights: every gun with irons puts its front sight's aim feature (post top, bead centre) and
 * its rear sight's centre on the sight line at x = 0, so the ADS pose (gun at -sightY) lands them on
 * the screen centre, and each weapon family gets its own sight picture.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FURNITURE, GUNS, Kit } from '../src/client/features/weapons/gunkit';
import { WEAPONS } from '../src/shared/defs/weapons';

const mat = () => new THREE.MeshBasicMaterial();
const IRONS = ['ar', 'smg', 'lmg', 'shotgun', 'pistol', 'machinepistol'];

function build(model: string, atts: string[] = []) {
  const kit = new Kit(new THREE.Group(), mat, null, FURNITURE[model] ?? 'poly');
  const b = GUNS[model]!(kit, atts);
  return { kit, b };
}

describe('iron sights', () => {
  const guns = WEAPONS.filter((w) => IRONS.includes(w.class) && !w.wonder && w.model !== 'p90');

  it('front and rear sights sit on the sight line, front ahead of rear', () => {
    for (const w of guns) {
      const { kit, b } = build(w.model);
      const { front, rear } = kit.irons;
      expect(front, w.id).toBeDefined();
      expect(front!.x, w.id).toBe(0);
      expect(front!.y, w.id).toBeCloseTo(b.sightY, 6);
      if (w.class === 'shotgun') continue; // bead only
      expect(rear, w.id).toBeDefined();
      expect(rear!.y, w.id).toBeCloseTo(b.sightY, 6);
      expect(front!.z, w.id).toBeLessThan(rear!.z);
      // Rear sight ahead of the eye (-adsZ) and clear of the near plane.
      expect(-b.adsZ - rear!.z, w.id).toBeGreaterThan(0.15);
    }
  });

  it('the rear sight folds away under an optic', () => {
    for (const id of ['ak47', 'm16a4', 'mp5', 'm60', 'g18']) {
      const def = WEAPONS.find((w) => w.id === id)!;
      const o = def.attachments.find((a) => a === 'reddot' || a === 'reflex' || a === 'acog');
      if (!o) continue;
      expect(build(def.model, [o]).kit.irons.rear, id).toBeUndefined();
    }
  });
});
