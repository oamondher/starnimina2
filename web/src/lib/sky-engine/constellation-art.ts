/**
 * Sky Engine — Stellarium Constellation Art (Johan Meuris)
 *
 * Uses the official Stellarium constellation illustrations by Johan Meuris,
 * released under the Free Art License. 85 constellation PNG textures are
 * positioned on the celestial sphere using 3 anchor stars per constellation.
 *
 * Each anchor maps a pixel position in the texture to a real star's RA/Dec.
 * An affine transform from image UV space → 3D sphere positions is computed
 * from these 3 anchors, then applied to the 4 image corners to create a
 * textured quad on the celestial sphere.
 */

import * as THREE from 'three';
import { raDecToCartesian } from './astro';

// Import the pre-generated mapping data
import artData from './stellarium-art-data.json';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface ArtAnchor {
  ra: number;   // hours
  dec: number;  // degrees
  u: number;    // image x / width [0..1]
  v: number;    // image y / height [0..1]
  hip: number;
}

interface ConstellationArtEntry {
  id: string;
  name: string;
  file: string;
  size: [number, number];
  anchors: ArtAnchor[];
}

// ═══════════════════════════════════════════════════════════════
// MATH — Affine transform from 3 UV anchors → 3D positions
// ═══════════════════════════════════════════════════════════════

/**
 * Compute affine coefficients that map (u, v) → (x, y, z)
 * using 3 anchor points. Returns coefficients such that:
 *   x = ax*u + bx*v + cx   (and same for y, z)
 */
function computeAffine(
  anchors: { u: number; v: number; pos: [number, number, number] }[]
): { a: [number, number, number]; b: [number, number, number]; c: [number, number, number] } | null {
  const [p0, p1, p2] = anchors;

  // Solve 2D affine: P = A*u + B*v + C
  const du1 = p1.u - p0.u;
  const dv1 = p1.v - p0.v;
  const du2 = p2.u - p0.u;
  const dv2 = p2.v - p0.v;

  const det = du1 * dv2 - du2 * dv1;
  if (Math.abs(det) < 1e-10) return null;

  const invDet = 1 / det;

  const a: [number, number, number] = [0, 0, 0];
  const b: [number, number, number] = [0, 0, 0];
  const c: [number, number, number] = [0, 0, 0];

  for (let i = 0; i < 3; i++) {
    const dp1 = p1.pos[i] - p0.pos[i];
    const dp2 = p2.pos[i] - p0.pos[i];
    a[i] = (dp1 * dv2 - dp2 * dv1) * invDet;
    b[i] = (du1 * dp2 - du2 * dp1) * invDet;
    c[i] = p0.pos[i] - a[i] * p0.u - b[i] * p0.v;
  }

  return { a, b, c };
}

/** Apply affine transform to map UV → 3D position, then normalize to sphere */
function applyAffine(
  u: number, v: number,
  affine: { a: [number, number, number]; b: [number, number, number]; c: [number, number, number] },
  radius: number
): [number, number, number] {
  const x = affine.a[0] * u + affine.b[0] * v + affine.c[0];
  const y = affine.a[1] * u + affine.b[1] * v + affine.c[1];
  const z = affine.a[2] * u + affine.b[2] * v + affine.c[2];

  // Normalize to sphere surface
  const len = Math.sqrt(x * x + y * y + z * z);
  if (len < 1e-10) return [0, radius, 0];
  const scale = radius / len;
  return [x * scale, y * scale, z * scale];
}

// ═══════════════════════════════════════════════════════════════
// BUILD — Create textured quad for each constellation
// ═══════════════════════════════════════════════════════════════

const loader = new THREE.TextureLoader();

/** Scale factor to shrink constellation art (0.55 = 55% of original size) */
const ART_SCALE = 0.55;

/**
 * Build a single constellation art mesh.
 *
 * Uses 3 anchor stars to compute an affine transform from image UV → 3D,
 * then maps the 4 image corners to positions on the celestial sphere.
 * Creates a subdivided quad for smooth curvature on large constellations.
 * The quad is scaled down around its center to avoid overlapping.
 */
/** Cold starlight palette: deep-blue shadows → near-white highlights */
const ART_COLD_SHADOW = new THREE.Color(0.06, 0.12, 0.28);
const ART_COLD_HIGHLIGHT = new THREE.Color(0.80, 0.91, 1.0);
/** Exposed for SkyEngine to use as the "stroke" reference — keep as cold highlight */
const ART_STROKE = ART_COLD_HIGHLIGHT;

const artVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const artFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uShadow;
  uniform vec3 uHighlight;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    // Luminance of the original warm texture
    float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    // Remap: dark areas → deep cold blue; bright areas → cold white
    vec3 col = mix(uShadow, uHighlight, lum);
    // Alpha: texture alpha × luminance weight × master opacity
    float a = tex.a * pow(lum, 0.55) * uOpacity;
    // Not premultiplied — additive blending (SRC_ALPHA, ONE) multiplies by alpha itself
    gl_FragColor = vec4(col, a);
  }
`;

function buildArtMesh(
  entry: ConstellationArtEntry,
  sphereRadius: number,
  anisotropy: number
): THREE.Mesh | null {
  if (entry.anchors.length < 3) return null;

  // Convert anchor stars to 3D positions
  const anchorData = entry.anchors.map(a => ({
    u: a.u,
    v: a.v,
    pos: raDecToCartesian(a.ra, a.dec, sphereRadius) as [number, number, number],
  }));

  // Compute affine transform from first 3 anchors
  const affine = computeAffine(anchorData.slice(0, 3));
  if (!affine) return null;

  // Subdivide the quad for smooth sphere curvature
  // UV range shrunk around center (0.5, 0.5) by ART_SCALE
  const subdiv = 8;
  const verts: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const uvMin = 0.5 - 0.5 * ART_SCALE;
  const uvMax = 0.5 + 0.5 * ART_SCALE;

  for (let iy = 0; iy <= subdiv; iy++) {
    for (let ix = 0; ix <= subdiv; ix++) {
      const t = ix / subdiv;
      const s = iy / subdiv;
      // Map to shrunk UV range for affine, but keep full [0,1] for texture
      const u = uvMin + t * (uvMax - uvMin);
      const v = uvMin + s * (uvMax - uvMin);
      const [px, py, pz] = applyAffine(u, v, affine, sphereRadius);
      verts.push(px, py, pz);
      uvs.push(t, 1 - s); // full texture UV [0..1], flip V for Three.js
    }
  }

  for (let iy = 0; iy < subdiv; iy++) {
    for (let ix = 0; ix < subdiv; ix++) {
      const a = iy * (subdiv + 1) + ix;
      const b = a + 1;
      const c = a + (subdiv + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  // Load the PNG texture
  const texPath = `/media/constellation-art/${entry.file}`;
  const texture = loader.load(texPath);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy; // crisper lines at grazing angles near the horizon

  const material = new THREE.ShaderMaterial({
    vertexShader: artVertexShader,
    fragmentShader: artFragmentShader,
    uniforms: {
      uMap: { value: texture },
      uOpacity: { value: 0 },
      uShadow: { value: ART_COLD_SHADOW.clone() },
      uHighlight: { value: ART_COLD_HIGHLIGHT.clone() },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.constellationName = entry.name;
  mesh.userData.constellationId = entry.id;

  // Store center position for label placement (center of the affine-mapped quad)
  const [cx, cy, cz] = applyAffine(0.5, 0.5, affine, sphereRadius);
  mesh.userData.centerPosition = new THREE.Vector3(cx, cy, cz);

  mesh.renderOrder = -1; // render behind stars
  return mesh;
}

// ═══════════════════════════════════════════════════════════════
// PUBLIC API
// ═══════════════════════════════════════════════════════════════

/**
 * Build all 85 constellation art meshes as a THREE.Group.
 */
export function buildConstellationArtGroup(sphereRadius: number = 494, anisotropy: number = 1): THREE.Group {
  const group = new THREE.Group();
  const entries = artData as ConstellationArtEntry[];

  for (const entry of entries) {
    const mesh = buildArtMesh(entry, sphereRadius, anisotropy);
    if (mesh) {
      group.add(mesh);
    }
  }

  return group;
}

/**
 * Update constellation art opacity based on FOV.
 * Visible at mid-range (20°–90°), fades at extremes.
 */
export function updateConstellationArtOpacity(group: THREE.Group, fov: number): void {
  let opacity: number;
  if (fov < 10) {
    opacity = 0;
  } else if (fov < 25) {
    opacity = ((fov - 10) / 15) * 0.25;
  } else if (fov <= 70) {
    opacity = 0.25;
  } else if (fov <= 100) {
    opacity = 0.25 - ((fov - 70) / 30) * 0.15;
  } else {
    opacity = 0.10;
  }

  for (const child of group.children) {
    if (child instanceof THREE.Mesh) setArtOpacity(child, opacity);
  }
}

/** Set the opacity of one constellation art mesh */
export function setArtOpacity(mesh: THREE.Mesh, opacity: number): void {
  const mat = mesh.material as THREE.ShaderMaterial;
  if (mat.uniforms?.uOpacity) mat.uniforms.uOpacity.value = opacity;
}

/** Shift the highlight colour for the revealed constellation (e.g. brighter cold white) */
export function setArtColor(mesh: THREE.Mesh, color: THREE.Color): void {
  const mat = mesh.material as THREE.ShaderMaterial;
  if (mat.uniforms?.uHighlight) (mat.uniforms.uHighlight.value as THREE.Color).copy(color);
}

export { ART_STROKE };
