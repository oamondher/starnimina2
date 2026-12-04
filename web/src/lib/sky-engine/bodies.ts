/**
 * Sky Engine — true-scale Solar-System bodies (immersive mode only)
 *
 * - Planets are drawn at their REAL angular diameter (computed from the
 *   JPL approximate ephemeris distance + equatorial radius), oriented with
 *   their IAU pole and spinning at their sidereal rotation rate.
 * - Phase / lighting uses the real Sun→planet direction (inner planets show phases).
 * - Saturn's rings use real radii (C ring 1.24 R → A ring 2.27 R) in the planet's equatorial plane.
 * - A glow sprite per body keeps them visible at wide field; it fades as the true disc grows.
 * - Surfaces use real equirectangular maps from Solar System Scope (CC BY 4.0,
 *   https://www.solarsystemscope.com/textures/) listed in PLANET_TEXTURES; the
 *   procedural shader is the fallback while a map loads or if it fails.
 *   The map's central meridian is NOT synchronised with the planet's real rotation phase.
 *
 * Everything here lives in the equatorial frame (child of the celestial sphere).
 */

import * as THREE from 'three';
import {
  raDecToCartesian,
  planetPositions,
  sunPosition,
  PLANET_PHYSICAL,
  type PlanetData,
  type MoonData,
} from './astro';
import {
  planetBodyVertexShader,
  planetBodyFragmentShader,
  ringBodyVertexShader,
  ringBodyFragmentShader,
  bodyGlowVertexShader,
  bodyGlowFragmentShader,
} from './shaders';

export const PLANET_SPHERE_R = 497;
export const MOON_SPHERE_R = 495;

/**
 * Real texture maps (equirectangular, 2K) — Solar System Scope, CC BY 4.0.
 * Files live in /public/textures/planets/ (see CREDITS.txt there). Only list files that exist.
 */
export const PLANET_TEXTURES: Partial<Record<string, string>> = {
  Mercury: '/textures/planets/2k_mercury.jpg',
  Venus: '/textures/planets/2k_venus_atmosphere.jpg',
  Mars: '/textures/planets/2k_mars.jpg',
  Jupiter: '/textures/planets/2k_jupiter.jpg',
  Saturn: '/textures/planets/2k_saturn.jpg',
  Uranus: '/textures/planets/2k_uranus.jpg',
  Neptune: '/textures/planets/2k_neptune.jpg',
};
/**
 * Saturn ring radial profile (colour + opacity), same source. Measured on the strip:
 * x=114 px ↔ C-ring inner edge (1.239 R), x=1940 px ↔ A-ring outer edge (2.269 R);
 * B-ring and Cassini-division edges then fall within ~5 px of their real radii.
 * So the 2048 px strip spans r = 1.1747 R … 2.3290 R linearly.
 */
export const SATURN_RING_TEXTURE = '/textures/planets/2k_saturn_ring_alpha.png';
const RING_TEX_R0 = 1.1747;
const RING_TEX_R1 = 2.3290;

const PLANET_TYPE: Record<string, number> = {
  Mercury: 0, Venus: 1, Mars: 2, Jupiter: 3, Saturn: 4, Uranus: 5, Neptune: 6,
};
/** Polar flattening (real) */
const FLATTENING: Record<string, number> = { Jupiter: 0.0649, Saturn: 0.098, Uranus: 0.0229, Neptune: 0.0171 };
/** Glow tint — close to the planets' true colour impression */
const GLOW_TINT: Record<string, [number, number, number]> = {
  Mercury: [1.0, 0.93, 0.85], Venus: [1.0, 0.97, 0.9], Mars: [1.0, 0.62, 0.42],
  Jupiter: [1.0, 0.94, 0.82], Saturn: [1.0, 0.9, 0.7], Uranus: [0.72, 0.94, 1.0], Neptune: [0.55, 0.7, 1.0],
  Moon: [0.92, 0.94, 1.0],
};

const ORDER = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'] as const;

interface PlanetEntry {
  name: string;
  mesh: THREE.Mesh;
  ring: THREE.Mesh | null;
  data: PlanetData;
  /** unit direction in the equatorial frame */
  dir: THREE.Vector3;
  /** true angular radius, radians */
  angR: number;
  poleQ: THREE.Quaternion;
}

export interface BodyHit { name: string; dir: THREE.Vector3; angR: number }

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _m3 = new THREE.Matrix3();
const Y = new THREE.Vector3(0, 1, 0);

export class SolarSystemLayer {
  readonly group = new THREE.Group();
  private planets = new Map<string, PlanetEntry>();
  private glow: THREE.Points;
  private glowSize: Float32Array;
  private glowAlpha: Float32Array;
  private sphereGeo = new THREE.SphereGeometry(1, 64, 48);
  private textures: THREE.Texture[] = [];
  private moon: { data: MoonData; dir: THREE.Vector3; angR: number } | null = null;
  private sunEq = new THREE.Vector3();
  private time = new Date();
  private visible = true;

  constructor(private readonly pixelRatio: number) {
    this.group.name = 'solar-system';

    // Glow sprites: 7 planets + Moon (index 7)
    const n = ORDER.length + 1;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const col = new Float32Array(n * 3);
    [...ORDER, 'Moon'].forEach((name, i) => col.set(GLOW_TINT[name], i * 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.glowSize = new Float32Array(n);
    this.glowAlpha = new Float32Array(n);
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.glowSize, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.glowAlpha, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: bodyGlowVertexShader,
      fragmentShader: bodyGlowFragmentShader,
      uniforms: { uPixelRatio: { value: pixelRatio } },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    this.glow = new THREE.Points(geo, mat);
    this.glow.frustumCulled = false;
    this.glow.renderOrder = 20;
    this.group.add(this.glow);

    const loader = new THREE.TextureLoader();
    for (const name of ORDER) {
      const url = PLANET_TEXTURES[name];
      let map: THREE.Texture | null = null;
      // uHasMap flips to 1 only once the image has decoded (procedural fallback meanwhile / on error).
      // Raw (non-linearised) values on purpose: the shader exposure was tuned on display-space albedos.
      const hasMap = { value: 0 };
      if (url) {
        map = loader.load(url, () => { hasMap.value = 1; }, undefined, () => { hasMap.value = 0; });
        map.anisotropy = 4;
        this.textures.push(map);
      }
      const mat = new THREE.ShaderMaterial({
        vertexShader: planetBodyVertexShader,
        fragmentShader: planetBodyFragmentShader,
        uniforms: {
          uLightView: { value: new THREE.Vector3(0, 0, 1) },
          uType: { value: PLANET_TYPE[name] },
          uMap: { value: map },
          uHasMap: hasMap,
          uSeed: { value: PLANET_TYPE[name] * 7.31 },
        },
      });
      const mesh = new THREE.Mesh(this.sphereGeo, mat);
      mesh.name = name;
      mesh.frustumCulled = false;
      this.group.add(mesh);

      // Pole orientation: body +Y → IAU north pole direction (equatorial frame)
      const phys = PLANET_PHYSICAL[name];
      const [px, py, pz] = raDecToCartesian(phys.poleRa, phys.poleDec, 1);
      const poleQ = new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(px, py, pz).normalize());

      let ring: THREE.Mesh | null = null;
      if (name === 'Saturn') {
        const rg = new THREE.RingGeometry(1.235, 2.275, 192, 1);
        const ringHasMap = { value: 0 };
        const ringMap = loader.load(SATURN_RING_TEXTURE, () => { ringHasMap.value = 1; }, undefined, () => { ringHasMap.value = 0; });
        ringMap.wrapS = ringMap.wrapT = THREE.ClampToEdgeWrapping;
        this.textures.push(ringMap);
        const rm = new THREE.ShaderMaterial({
          vertexShader: ringBodyVertexShader,
          fragmentShader: ringBodyFragmentShader,
          uniforms: {
            uSunWorld: { value: new THREE.Vector3() },
            uCenter: { value: new THREE.Vector3() },
            uPlanetR: { value: 1 },
            uNormalWorld: { value: new THREE.Vector3() },
            uCamWorld: { value: new THREE.Vector3() },
            uRingMap: { value: ringMap },
            uHasRingMap: ringHasMap,
            uRingTexR: { value: new THREE.Vector2(RING_TEX_R0, RING_TEX_R1) },
          },
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        ring = new THREE.Mesh(rg, rm);
        ring.rotation.x = -Math.PI / 2; // ring plane = body equator (XZ)
        ring.frustumCulled = false;
        ring.renderOrder = 5;
        mesh.add(ring);
      }

      this.planets.set(name, {
        name, mesh, ring, poleQ,
        data: null as unknown as PlanetData,
        dir: new THREE.Vector3(),
        angR: 0,
      });
    }
  }

  /** Recompute ephemeris positions (call every ~0.5 s of sky time, not every frame) */
  setTime(date: Date, moon: MoonData | null): void {
    this.time = date;
    const sun = sunPosition(date);
    const [sx, sy, sz] = raDecToCartesian(sun.ra, sun.dec, 1);
    this.sunEq.set(sx, sy, sz).normalize();

    for (const p of planetPositions(date)) {
      const e = this.planets.get(p.name);
      if (!e) continue;
      e.data = p;
      const [x, y, z] = raDecToCartesian(p.ra, p.dec, 1);
      e.dir.set(x, y, z).normalize();
      e.angR = (p.angularDiam / 3600) * (Math.PI / 180) / 2;
      const R = PLANET_SPHERE_R * Math.tan(e.angR);
      const f = FLATTENING[p.name] ?? 0;
      e.mesh.position.copy(e.dir).multiplyScalar(PLANET_SPHERE_R);
      e.mesh.scale.set(R, R * (1 - f), R);
    }

    if (moon) {
      const [x, y, z] = raDecToCartesian(moon.ra, moon.dec, 1);
      this.moon = {
        data: moon,
        dir: new THREE.Vector3(x, y, z).normalize(),
        angR: (moon.angularDiam * Math.PI / 180) / 2,
      };
    }

    // Glow positions (slightly inside the body sphere so the disc wins once resolved)
    const pos = this.glow.geometry.getAttribute('position') as THREE.BufferAttribute;
    ORDER.forEach((name, i) => {
      const e = this.planets.get(name)!;
      pos.setXYZ(i, e.dir.x * 496, e.dir.y * 496, e.dir.z * 496);
    });
    if (this.moon) {
      const d = this.moon.dir;
      pos.setXYZ(ORDER.length, d.x * 494, d.y * 494, d.z * 494);
    }
    pos.needsUpdate = true;
  }

  /**
   * Per-frame update: spin, lighting in view space, glow size/fade.
   * @param celestial the celestial-sphere group (equatorial → world)
   */
  update(camera: THREE.PerspectiveCamera, celestial: THREE.Object3D, fovDeg: number, viewportH: number, showMoon: boolean): void {
    if (!this.visible) return;
    const pxPerRad = (viewportH / 2) / Math.tan((fovDeg * Math.PI / 180) / 2);
    const hours = this.time.getTime() / 3_600_000;
    const AU_SUN = 1.0;

    camera.updateMatrixWorld();
    _m3.setFromMatrix4(camera.matrixWorldInverse);
    const celestialRot = new THREE.Quaternion();
    celestial.getWorldQuaternion(celestialRot);

    ORDER.forEach((name, i) => {
      const e = this.planets.get(name)!;
      if (!e.data) return;
      const discPx = e.angR * pxPerRad;

      // Spin about the pole at the true sidereal rate (prime-meridian phase is illustrative)
      const phys = PLANET_PHYSICAL[name];
      const spin = ((hours / phys.rotationHours) % 1) * Math.PI * 2;
      _q.setFromAxisAngle(Y, spin);
      e.mesh.quaternion.copy(e.poleQ).multiply(_q);
      e.mesh.visible = discPx > 0.6;

      // Light: from the planet toward the Sun (geocentric vectors, AU)
      _v.copy(this.sunEq).multiplyScalar(AU_SUN).sub(_v2.copy(e.dir).multiplyScalar(e.data.distAU)).normalize();
      _v.applyQuaternion(celestialRot).applyMatrix3(_m3).normalize();
      ((e.mesh.material as THREE.ShaderMaterial).uniforms.uLightView.value as THREE.Vector3).copy(_v);

      if (e.ring) {
        const u = (e.ring.material as THREE.ShaderMaterial).uniforms;
        const sunW = _v2.copy(this.sunEq).applyQuaternion(celestialRot);
        (u.uSunWorld.value as THREE.Vector3).copy(sunW);
        e.mesh.getWorldPosition(u.uCenter.value as THREE.Vector3);
        u.uPlanetR.value = e.mesh.scale.x * 1.0;
        (u.uNormalWorld.value as THREE.Vector3).set(0, 1, 0).applyQuaternion(e.mesh.getWorldQuaternion(_q));
        camera.getWorldPosition(u.uCamWorld.value as THREE.Vector3);
      }

      // Glow: star-like size from magnitude, fades while the disc resolves
      const flux = Math.pow(10, -0.4 * (e.data.mag + 1.5));
      const zoom = Math.min(60 / Math.max(fovDeg, 1), 2.8);
      const size = Math.max(3.2, Math.min(24, Math.sqrt(flux) * 34 * zoom));
      this.glowSize[i] = size + discPx * 2.5;
      const fade = 1 - THREE.MathUtils.smoothstep(discPx, 2.5, 14);
      const magA = THREE.MathUtils.clamp(1.15 - e.data.mag * 0.12, 0.35, 1.0);
      this.glowAlpha[i] = fade * magA;
    });

    // Moon glow: soft halo, scaled by illumination
    const mi = ORDER.length;
    if (this.moon && showMoon) {
      const discPx = this.moon.angR * pxPerRad;
      this.glowSize[mi] = Math.min(900, discPx * 7 + 30);
      const illum = this.moon.data.illumination;
      this.glowAlpha[mi] = (0.12 + 0.5 * illum) * (1 - THREE.MathUtils.smoothstep(discPx, 60, 260)) * 0.6;
    } else {
      this.glowAlpha[mi] = 0;
    }

    const g = this.glow.geometry;
    (g.getAttribute('aSize') as THREE.BufferAttribute).needsUpdate = true;
    (g.getAttribute('aAlpha') as THREE.BufferAttribute).needsUpdate = true;
  }

  setVisible(v: boolean): void {
    this.visible = v;
    for (const e of this.planets.values()) e.mesh.visible = v;
    // Glow points also carry the Moon halo; keep the object, zero planet alphas
    if (!v) for (let i = 0; i < ORDER.length; i++) this.glowAlpha[i] = 0;
    (this.glow.geometry.getAttribute('aAlpha') as THREE.BufferAttribute).needsUpdate = true;
  }

  /** Body nearest to a view ray (equatorial-frame unit vector) within `tolRad` */
  pick(rayEq: THREE.Vector3, tolRad: number, includeMoon: boolean): BodyHit | null {
    let best: BodyHit | null = null;
    let bestScore = Infinity;
    const consider = (name: string, dir: THREE.Vector3, angR: number) => {
      const ang = rayEq.angleTo(dir);
      const lim = Math.max(angR * 1.15, tolRad);
      if (ang < lim && ang / lim < bestScore) {
        bestScore = ang / lim;
        best = { name, dir: dir.clone(), angR };
      }
    };
    if (this.visible) for (const e of this.planets.values()) if (e.data) consider(e.name, e.dir, e.angR);
    if (includeMoon && this.moon) consider('Moon', this.moon.dir, this.moon.angR);
    return best;
  }

  /** Current direction + true angular radius of a body (equatorial frame) */
  getBody(name: string): BodyHit | null {
    if (name === 'Moon') return this.moon ? { name, dir: this.moon.dir.clone(), angR: this.moon.angR } : null;
    const e = this.planets.get(name);
    return e && e.data ? { name, dir: e.dir.clone(), angR: e.angR } : null;
  }

  getPlanetData(name: string): PlanetData | null {
    return this.planets.get(name)?.data ?? null;
  }

  dispose(): void {
    this.sphereGeo.dispose();
    for (const e of this.planets.values()) {
      (e.mesh.material as THREE.Material).dispose();
      if (e.ring) { e.ring.geometry.dispose(); (e.ring.material as THREE.Material).dispose(); }
    }
    for (const t of this.textures) t.dispose();
    this.glow.geometry.dispose();
    (this.glow.material as THREE.Material).dispose();
    this.group.removeFromParent();
  }
}
