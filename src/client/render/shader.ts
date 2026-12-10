/**
 * The look shader (ported from reference/yard-lab.html): optional vertex snap (PS1 wobble) and
 * affine texture warp, baked per-vertex light (vertex colours) or a per-object light sampled from
 * the bake (`dyn`, for players and the viewmodel), emissive, fog. Global uniforms (`G`) are shared
 * by every material, so time of day / look toggles are one assignment.
 *
 * Atmosphere (all retro presets): the sky dome fades to the fog colour at the horizon so the world
 * dissolves into the sky instead of meeting it at a seam, and unfogged backdrops (mountains, hills)
 * take a partial haze by distance (aerial perspective) instead of standing out as dark cut-outs.
 */
import * as THREE from 'three';
import { bindTexture } from './textures';

THREE.ColorManagement.enabled = false;

/** Shared uniforms (objects shared by reference across all look materials). */
export const G = {
  uSnap: { value: new THREE.Vector2(320, 180) },
  /** 0 off, 1 pixel, 2.5 heavy. */
  uJitter: { value: 0 },
  uAffine: { value: 0 },
  /** 1 baked light, 0 realtime sun/ambient (debug). */
  uBake: { value: 1 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSun: { value: new THREE.Color() },
  uAmb: { value: new THREE.Color() },
  uFogColor: { value: new THREE.Color() },
  uFogNear: { value: 20 },
  uFogFar: { value: 80 },
  /** Retro strength fog distance multiplier (1 = the map's own fog). */
  uFogScale: { value: 1 },
  /** Max haze on unfogged backdrops (0..1), per time of day (render/grade.ts). */
  uHaze: { value: 0.6 },
  /** Sky horizon band: fully fog-coloured below x, pure sky above y (dome elevation, -1..1). */
  uHorizon: { value: new THREE.Vector2(-0.03, 0.2) },
  /** Muzzle flash light around the camera. */
  uFlash: { value: 0 },
  uUnlit: { value: 0 },
  uUnlitColor: { value: new THREE.Color(1, 1, 1) },
};

const VS = /* glsl */ `
uniform vec2 uSnap, uRepeat;
uniform float uJitter, uSnapMul, uAffine, uAffMul, uBake, uDynOn, uFogNear, uFogFar, uFogScale, uNoFog, uHaze, uHazeOn, uSky, uFlash, uUnlit;
uniform vec2 uHorizon;
uniform vec3 uUnlitColor;
uniform vec3 uSunDir, uSun, uAmb, uDyn;
uniform float uWorldUV;
#ifdef USE_FX
uniform vec2 uFxOff;
#endif
varying vec3 vLight;
varying vec3 vUvA;
varying float vFog;
#ifdef USE_BLEND
attribute float blend;
uniform vec2 uBlendRepeat;
varying vec3 vUvB;
varying vec2 vWxz;
varying float vBlend;
#endif
#ifdef SNAP_DEPTH
varying vec4 vSnapD;
#endif
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec4 mv = viewMatrix * wp;
  vec4 p = projectionMatrix * mv;
#ifdef SNAP_DEPTH
  vec2 p0 = p.xy;
#endif
  if (uJitter * uSnapMul > 0.0) { vec2 s = uSnap / uJitter; p.xy = floor(p.xy / p.w * s + 0.5) / s * p.w; }
  gl_Position = p;
  vec3 n = normalize(mat3(modelMatrix) * normal);
#ifdef SNAP_DEPTH
  // Clip-space snap offset, z and w: divided by the interpolated w in the fragment shader they give
  // the screen-linear snap shift and depth of this pixel.
  vSnapD = vec4(p.xy - p0, p.z, p.w);
#endif
  vec3 light = uAmb + uSun * max(dot(n, uSunDir), 0.0);
#ifdef USE_COLOR
  light = mix(light, color, uBake);
#endif
  if (uDynOn > 0.5) light = mix(light, uDyn * (0.7 + 0.3 * max(n.y, 0.0)), uBake);
  light = mix(light, uUnlitColor, uUnlit);
  light *= 1.0 - 0.07 * hash(floor(wp.xyz * 1.7)) * (1.0 - uUnlit) * (1.0 - uDynOn);
  vLight = light + vec3(1.0, 0.8, 0.5) * uFlash * (1.0 - smoothstep(0.0, 9.0, length(mv.xyz)));
  float w = mix(1.0, p.w, uAffine * uAffMul);
  // World-space UVs on upward faces: the texture runs on across tiles of any size.
  vec2 uv0 = uWorldUV > 0.5 && n.y > 0.7 ? vec2(wp.x, wp.z) : uv;
  vec2 uvR = uv0 * uRepeat;
#ifdef USE_FX
  uvR += uFxOff;
#endif
  vUvA = vec3(uvR * w, w);
#ifdef USE_BLEND
  vUvB = vec3(uv0 * uBlendRepeat * w, w);
  vWxz = wp.xz;
  vBlend = blend;
#endif
  float d = length(mv.xyz);
  if (uSky > 0.5) vFog = 1.0 - smoothstep(uHorizon.x, uHorizon.y, normalize(position).y);
  else if (uNoFog > 0.5) vFog = uHazeOn * uHaze * clamp(d / (2.0 * uFogFar * uFogScale), 0.0, 1.0);
  else vFog = smoothstep(uFogNear * uFogScale, uFogFar * uFogScale, d);
}`;

const FS = /* glsl */ `
uniform sampler2D tMap;
uniform vec3 uTint, uFogColor;
uniform float uEmissive, uOpacity;
#ifdef USE_FX
uniform float uFxGlow, uFxHue;
uniform vec2 uFxKey;
#endif
varying vec3 vLight;
varying vec3 vUvA;
varying float vFog;
#ifdef SNAP_DEPTH
uniform vec2 uPolyOffset, uSnap;
varying vec4 vSnapD;
#endif
#ifdef USE_BLEND
uniform sampler2D tBlend;
uniform vec3 uBlendTint;
uniform float uVary;
varying vec3 vUvB;
varying vec2 vWxz;
varying float vBlend;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y);
}
#endif
void main() {
#ifdef SNAP_DEPTH
  // Vertex snap moves triangles sideways but must not move depth: layered coplanar surfaces
  // (decals, depth levels) would otherwise fight. Depth is affine in screen space over a flat
  // triangle, so undo the pixel's snap shift with the depth gradient: the unsnapped surface depth.
  float z = 0.5 * vSnapD.z / vSnapD.w + 0.5;
  vec2 g = vec2(dFdx(z), dFdy(z));
  z -= dot(g, vSnapD.xy / vSnapD.w * uSnap);
  // gl_FragDepth bypasses the material's polygon offset (map depth levels), so apply it here, as
  // GL defines it: factor * max depth slope + units * the depth buffer's resolution (24-bit).
  if (uPolyOffset != vec2(0.0)) z += uPolyOffset.x * max(abs(g.x), abs(g.y)) + uPolyOffset.y / 16777216.0;
  gl_FragDepth = clamp(z, 0.0, 1.0);
#endif
  vec4 t = texture2D(tMap, vUvA.xy / vUvA.z);
  if (t.a < 0.5) discard;
  vec3 tint = uTint;
#ifdef USE_BLEND
  // Blend: the mask (per vertex) plus two octaves of world noise, cut at a stippled threshold in
  // world space (stable as the camera moves): ragged, dithered edges between grass and dirt.
  float n1 = vnoise(vWxz / 26.0);
  float n2 = vnoise(vWxz / 6.5 + 17.0);
  float bw = vBlend * 1.25 + (n1 * 0.65 + n2 * 0.35 - 0.7) * 1.2;
  float thr = 0.5 + (h2(floor(vWxz * 4.0)) - 0.5) * 0.45;
  if (bw > thr) {
    t = texture2D(tBlend, vUvB.xy / vUvB.z);
    tint = uBlendTint;
  } else tint *= mix(vec3(1.0 - uVary, 1.0 - uVary * 0.6, 1.0 - uVary * 1.2), vec3(1.0 + uVary * 0.5, 1.0 + uVary * 0.7, 1.0), n1 * 0.7 + n2 * 0.3);
#endif
#ifdef USE_FX
  // Animated camo: hue turn (Rodrigues rotation about grey), then self-glow on the bright texels.
  if (uFxHue != 0.0) {
    vec3 k = vec3(0.57735);
    float cs = cos(uFxHue), sn = sin(uFxHue);
    t.rgb = clamp(t.rgb * cs + cross(k, t.rgb) * sn + k * dot(k, t.rgb) * (1.0 - cs), 0.0, 1.0);
  }
#endif
  vec3 c = t.rgb * tint * mix(vLight, vec3(1.0), uEmissive);
#ifdef USE_FX
  c += t.rgb * tint * smoothstep(uFxKey.x, uFxKey.y, max(t.r, max(t.g, t.b))) * uFxGlow;
#endif
  gl_FragColor = vec4(mix(c, uFogColor, vFog), uOpacity);
}`;

export interface LookMaterialOpts {
  /** Texture recipe id. */
  texture: string;
  /** UV multiplier (MaterialDef.uvMul). Default [1, 1]. */
  uvMul?: [number, number];
  /** Prototype `rep`: one texture tile every `rep` metres (sets uvMul = 1/rep). */
  rep?: number | [number, number];
  tint?: number;
  emissive?: number;
  side?: 'front' | 'back' | 'double';
  /** Uses vertex colours from the bake (default true unless `dyn`). */
  bake?: boolean;
  fog?: boolean;
  /** Affine warp multiplier (default 1; 0 for the sky). */
  affine?: number;
  /** Lit by a per-object light (`setDynLight`) instead of vertex colours: players, viewmodel. */
  dyn?: boolean;
  /** The sky dome: fades to the fog colour at the horizon. */
  sky?: boolean;
  /** Vertex snap on/off (default on, except the viewmodel: `dyn` + `fog: false`, which would jitter while it sways). */
  snap?: boolean;
  /**
   * Distance haze for `fog: false` materials (0..1). Default 1 for baked world materials (map
   * backdrops such as mountains), 0 for the sky, `dyn` objects and unbaked ones.
   */
  haze?: number;
  /** Upward faces use world (x, z) UVs (MaterialDef.worldUV). */
  worldUV?: boolean;
  /** A second texture blended in by the `blend` vertex attribute and world noise (MaterialDef.blend). */
  blend?: { texture: string; uvMul?: [number, number]; tint?: number };
  /** Base texture variation across the world, 0..1 (MaterialDef.vary; needs `blend`). */
  vary?: number;
}

export type LookMaterial = THREE.ShaderMaterial & { uniforms: { tMap: { value: THREE.Texture }; uTint: { value: THREE.Color }; uDyn: { value: THREE.Color }; uOpacity: { value: number }; uSnapMul: { value: number }; uPolyOffset?: { value: THREE.Vector2 } } };

const SIDES = { front: THREE.FrontSide, back: THREE.BackSide, double: THREE.DoubleSide } as const;

/** Snapping look materials, so the depth fix-up (SNAP_DEPTH) compiles in only while snap is on. */
const snapping = new Set<LookMaterial>();
let snapDepth = false;
function applySnapDepth(m: LookMaterial): void {
  if (('SNAP_DEPTH' in m.defines) === snapDepth) return;
  if (snapDepth) m.defines.SNAP_DEPTH = '';
  else delete m.defines.SNAP_DEPTH;
  m.needsUpdate = true;
}
/** Vertex snap on/off (renderer). Writing gl_FragDepth costs early-z, so it is only compiled in while snapping. */
export function setSnapDepth(on: boolean): void {
  if (on === snapDepth) return;
  snapDepth = on;
  for (const m of snapping) applySnapDepth(m);
}

/**
 * Animated textures (camos): a texture id with an fx entry gets the `USE_FX` shader variant and a
 * few uniforms shared by every material of that id, so the per-frame cost is one tiny update per
 * animated texture however many guns wear it (no texture repaint or upload). Values are computed
 * here in double precision and stepped: the scroll moves in whole texels of the 64 px base and the
 * glow / hue move in a few discrete levels, so the motion reads as pixel art, not a smooth smear.
 */
export interface TextureFx {
  /** UV scroll in texture tiles per second. */
  scroll?: readonly [number, number];
  glow?: number;
  pulse?: number;
  pulseHz?: number;
  key?: readonly [number, number];
  /** Hue turns per second. */
  hueHz?: number;
}
interface FxSlot {
  fx: TextureFx;
  off: { value: THREE.Vector2 };
  glow: { value: number };
  hue: { value: number };
  key: { value: THREE.Vector2 };
  /** Last clock value applied (seconds). */
  at: number;
}
const FX = new Map<string, FxSlot>();
const FX_TEXELS = 64;
const GLOW_LEVELS = 6;
const HUE_STEPS = 24;

/** Animate texture `id` on every look material made for it from now on (call before building meshes). */
export function setTextureFx(id: string, fx: TextureFx): void {
  const k = fx.key ?? [0.45, 0.8];
  FX.set(id, { fx, off: { value: new THREE.Vector2() }, glow: { value: fx.glow ?? 0 }, hue: { value: 0 }, key: { value: new THREE.Vector2(k[0], k[1]) }, at: -1 });
}

export const textureHasFx = (id: string) => FX.has(id);

const fract = (x: number) => x - Math.floor(x);

/** The fx uniforms at clock `t` (seconds). Exported for tests. */
export function fxValues(fx: TextureFx, t: number): { off: [number, number]; glow: number; hue: number } {
  const [su, sv] = fx.scroll ?? [0, 0];
  const step = (x: number) => Math.floor(fract(x) * FX_TEXELS) / FX_TEXELS;
  const wave = fx.pulse ? 0.5 + 0.5 * Math.sin(t * (fx.pulseHz ?? 0.5) * Math.PI * 2) : 0;
  const glow = (fx.glow ?? 0) + (fx.pulse ?? 0) * (Math.round(wave * GLOW_LEVELS) / GLOW_LEVELS);
  const hue = fx.hueHz ? (Math.floor(fract(t * fx.hueHz) * HUE_STEPS) / HUE_STEPS) * Math.PI * 2 : 0;
  return { off: [step(t * su), step(t * sv)], glow, hue };
}

function tickFx(s: FxSlot): void {
  const t = performance.now() / 1000;
  if (t === s.at) return;
  s.at = t;
  const v = fxValues(s.fx, t);
  s.off.value.set(v.off[0], v.off[1]);
  s.glow.value = v.glow;
  s.hue.value = v.hue;
}

export function makeLookMaterial(o: LookMaterialOpts): LookMaterial {
  let mul: [number, number] = o.uvMul ?? [1, 1];
  if (o.rep !== undefined) mul = Array.isArray(o.rep) ? [1 / o.rep[0], 1 / o.rep[1]] : [1 / o.rep, 1 / o.rep];
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...G,
      tMap: { value: null },
      uTint: { value: new THREE.Color(o.tint ?? 0xffffff) },
      uEmissive: { value: o.emissive ?? 0 },
      uRepeat: { value: new THREE.Vector2(mul[0], mul[1]) },
      uNoFog: { value: o.fog === false ? 1 : 0 },
      uHazeOn: { value: o.haze ?? (o.fog === false && !o.dyn && !o.sky && o.bake !== false ? 1 : 0) },
      uSky: { value: o.sky ? 1 : 0 },
      uSnapMul: { value: (o.snap ?? !(o.dyn && o.fog === false)) ? 1 : 0 },
      uPolyOffset: { value: new THREE.Vector2() },
      uAffMul: { value: o.affine ?? 1 },
      uDynOn: { value: o.dyn ? 1 : 0 },
      uDyn: { value: new THREE.Color(1, 1, 1) },
      uOpacity: { value: 1 },
      uWorldUV: { value: o.worldUV ? 1 : 0 },
      ...(o.blend ? { tBlend: { value: null }, uBlendRepeat: { value: new THREE.Vector2(...(o.blend.uvMul ?? [1, 1])) }, uBlendTint: { value: new THREE.Color(o.blend.tint ?? 0xffffff) }, uVary: { value: o.vary ?? 0 } } : {}),
    },
    vertexShader: VS,
    fragmentShader: FS,
    side: SIDES[o.side ?? 'front'],
    vertexColors: !o.dyn && o.bake !== false,
  }) as LookMaterial;
  m.defines ??= {};
  if (o.blend) m.defines.USE_BLEND = '';
  if (m.uniforms.uSnapMul.value) {
    // polygonOffset is set by the caller after creation (map depth levels): mirror it for SNAP_DEPTH.
    const po = m.uniforms.uPolyOffset!.value as THREE.Vector2;
    m.onBeforeRender = () => {
      if (m.polygonOffset) po.set(m.polygonOffsetFactor, m.polygonOffsetUnits);
      else po.set(0, 0);
    };
    snapping.add(m);
    m.addEventListener('dispose', () => snapping.delete(m));
    applySnapDepth(m);
  }
  const fx = FX.get(o.texture);
  if (fx) {
    m.defines.USE_FX = '';
    Object.assign(m.uniforms, { uFxOff: fx.off, uFxGlow: fx.glow, uFxHue: fx.hue, uFxKey: fx.key });
    const prev = m.onBeforeRender;
    m.onBeforeRender = function (...args) {
      tickFx(fx);
      prev.apply(this, args);
    };
  }
  bindTexture(m, o.texture);
  if (o.blend) bindTexture(m, o.blend.texture, 'tBlend');
  return m;
}

/** Set the per-object light of `dyn` materials. */
export function setDynLight(mats: readonly LookMaterial[], rgb: readonly number[], add = 0.05): void {
  for (const m of mats) m.uniforms.uDyn.value.setRGB(rgb[0]! + add, rgb[1]! + add, rgb[2]! + add);
}
