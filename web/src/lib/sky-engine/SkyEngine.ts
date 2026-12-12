/**
 * SkyEngine — Stellarium-quality 3D sky rendering engine
 *
 * Features:
 * - Celestial sphere with spherical projection
 * - Stars: magnitude-based size, B-V color, twinkling, diffraction spikes (GLSL)
 * - Procedural Milky Way with noise-based structure
 * - Atmospheric scattering (Rayleigh + Mie)
 * - Planets: VSOP87 simplified orbital mechanics (Mercury–Saturn)
 * - Moon: disc with phase illumination, earthshine, limb darkening
 * - Constellation lines (IAU 88 major)
 * - Equatorial coordinate grid
 * - HDR rendering with UnrealBloomPass + ACES Filmic tone mapping
 * - Deep zoom: 1°–120° FOV
 * - Level-of-detail (LOD) based on FOV
 * - Text labels (CSS overlay for planets, Moon, constellations)
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

import { buildStarCatalog, type StarCatalogData } from './catalog';
import {
  sunPosition,
  equatorialToHorizontal,
  raDecToCartesian,
  bvToRGB,
  spectToBV,
  planetPositions,
  moonPosition,
  lst,
  equatorialToHorizonMatrix,
  horizonVector,
  vectorToAltAz,
  PLANET_PHYSICAL,
  type PlanetData,
  type MoonData,
} from './astro';
import { SolarSystemLayer, PLANET_SPHERE_R, MOON_SPHERE_R } from './bodies';
import { METEOR_SHOWERS, showerStatus, moonPhaseName } from './ephemeris';
import {
  starVertexShader,
  starFragmentShader,
  atmosphereVertexShader,
  atmosphereFragmentShader,
  milkyWayVertexShader,
  milkyWayFragmentShader,
  proceduralMilkyWayFragmentShader,
  planetVertexShader,
  planetFragmentShader,
  planetSphereVertexShader,
  planetSphereFragmentShader,
  saturnRingVertexShader,
  saturnRingFragmentShader,
  gridVertexShader,
  gridFragmentShader,
  deepSpaceVertexShader,
  deepSpaceFragmentShader,
  dsoVertexShader,
  dsoFragmentShader,
  horizonVertexShader,
  horizonFragmentShader,
  landscapeVertexShader,
  landscapeFragmentShader,
  dustVertexShader,
  dustFragmentShader,
  nebulaVertexShader,
  nebulaFragmentShader,
  vignetteShader,
} from './shaders';
import { buildConstellationLines, CONSTELLATIONS } from './constellations';
import { buildConstellationArtGroup, setArtOpacity, setArtColor, ART_STROKE } from './constellation-art';

/** Brilliant cold white for the revealed/highlighted constellation figure */
const ART_HIGHLIGHT = new THREE.Color(1.0, 1.0, 1.0);
import { DSO_CATALOG, dsoColor, type DSOEntry } from './dso';

import type { SkyEngineOptions, ObserverLocation, StarPickData } from './types';

// ── Tone mapping shader ──
const toneMappingShader = {
  uniforms: {
    tDiffuse: { value: null },
    exposure: { value: 1.0 },
    gamma: { value: 2.2 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float exposure;
    uniform float gamma;
    varying vec2 vUv;
    
    vec3 ACESFilmic(vec3 x) {
      float a = 2.51;
      float b = 0.03;
      float c = 2.43;
      float d = 0.59;
      float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }
    
    void main() {
      vec4 texColor = texture2D(tDiffuse, vUv);
      vec3 color = texColor.rgb * exposure;
      
      // ACES Filmic tone mapping
      color = ACESFilmic(color);
      
      // Gamma correction
      color = pow(color, vec3(1.0 / gamma));
      
      gl_FragColor = vec4(color, 1.0);
    }
  `,
};

// ═══════════════════════════════════════════════════════════════
// STAR REVEAL — golden constellation drawing + particle burst
// ═══════════════════════════════════════════════════════════════

export interface RevealOptions {
  ra: number;            // hours
  dec: number;           // degrees
  /** IAU abbreviation (e.g. "Ori") — draws its golden stick figure */
  constellation?: string | null;
  /** Fly the camera to the star first (default true) */
  fly?: boolean;
  /** Called once the constellation has finished drawing */
  onComplete?: () => void;
}

interface RevealState {
  target: THREE.Vector3;          // local celestial-sphere coords
  segments: [THREE.Vector3, THREE.Vector3][];
  drawStart: number;              // seconds; < 0 while flying
  drawDuration: number;
  lines: LineSegments2 | null;
  burst: THREE.Points | null;
  halo: THREE.Points | null;
  completed: boolean;
  cinematic: boolean;             // flown reveal → slow final zoom
  onComplete?: () => void;
}

const REVEAL_GOLD = new THREE.Color(1.15, 1.02, 0.86); // warm starlight (slightly HDR) → soft bloom, no yellow haze

const burstVertexShader = /* glsl */ `
  attribute vec3 aDir;
  attribute float aSpeed;
  attribute float aSize;
  uniform vec3 uCenter;
  uniform float uProgress;
  uniform float uRadius;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    float p = clamp(uProgress, 0.0, 1.0);
    float travel = 1.0 - pow(1.0 - p, 3.0);           // ease-out cubic
    vec3 pos = uCenter + aDir * uRadius * aSpeed * travel;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    vAlpha = pow(1.0 - p, 1.4);
    gl_PointSize = aSize * (1.0 - 0.6 * p) * uPixelRatio;
  }
`;

const burstFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float glow = exp(-d * d * 4.0);
    gl_FragColor = vec4(uColor * glow, glow * vAlpha);
  }
`;

const haloVertexShader = /* glsl */ `
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uTime;
  varying float vPulse;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vPulse = 0.82 + 0.18 * sin(uTime * 1.6);
    gl_PointSize = uSize * vPulse * uPixelRatio;
  }
`;

const haloFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vPulse;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    if (d > 1.0) discard;
    float core = exp(-d * d * 30.0);
    float halo = exp(-d * d * 6.0) * 0.45;
    float ring = exp(-pow((d - 0.62) * 9.0, 2.0)) * 0.25;
    float a = (core + halo + ring) * uOpacity * vPulse;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

// ═══════════════════════════════════════════════════════════════
// SHOOTING STAR (METEOR) STATE
// ═══════════════════════════════════════════════════════════════

interface MeteorState {
  mesh: THREE.Mesh;
  startTime: number;
  duration: number;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  brightness: number;
}

export class SkyEngine {
  // ── Core Three.js ──
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private composer!: EffectComposer;
  private bloomPass: UnrealBloomPass | null = null;
  private bloomScale: number = 1;

  // ── Objects ──
  private starPoints!: THREE.Points;
  private dustPoints: THREE.Points | null = null;
  private cosmicDust: THREE.Points | null = null;
  private atmosphereMesh!: THREE.Mesh;
  private milkyWayMesh!: THREE.Mesh;
  private celestialSphere!: THREE.Group;
  private selectionRing: THREE.Mesh | null = null;
  private deepSpaceMesh: THREE.Mesh | null = null;
  private toneMapPass: ShaderPass | null = null;
  private sceneExposure: number = 1.2;
  private targetExposure: number = 1.2;

  // ── Planets, Moon, Constellations, Grid ──
  private planetPoints: THREE.Points | null = null;
  private planetGroup: THREE.Group | null = null;
  private planetMeshes: THREE.Mesh[] = [];
  private moonMesh: THREE.Mesh | null = null;
  private moonLight: THREE.DirectionalLight | null = null;
  private moonTexture: THREE.Texture | null = null;
  private moonDispMap: THREE.Texture | null = null;
  private constellationLines: THREE.LineSegments | null = null;
  private constellationArtGroup: THREE.Group | null = null;
  private nebulaGroup: THREE.Group | null = null;
  private showConstellationArt: boolean;
  private highlightedConstellation: string | null = null;
  private artOpacities: Map<string, number> = new Map();

  // ── Mobile touch zoom ──
  private lastPinchDist: number = 0;
  private isTouchZooming: boolean = false;

  // ── Shooting Stars (Meteors) ──
  private meteorGroup: THREE.Group | null = null;
  private activeMeteors: MeteorState[] = [];
  private nextMeteorTime: number = 0;
  private showMeteors: boolean = true;

  private gridLines: THREE.LineSegments | null = null;
  private labelOverlay: HTMLDivElement | null = null;
  private planetData: PlanetData[] = [];
  private moonData: MoonData | null = null;

  // ── DSOs (Deep Sky Objects) ──
  private dsoPoints: THREE.Points | null = null;
  private showDSOs: boolean = true;

  // ── Horizon / Ground ──
  private horizonMesh: THREE.Mesh | null = null;
  private showHorizon: boolean = false;

  // ── Milky Way texture ──
  private milkyWayTexture: THREE.Texture | null = null;

  // ── Time controls ──
  private timeSpeed: number = 0;  // 0 = paused (manual), 1 = real-time, N = Nx speed
  private realTimeMode: boolean = false;
  private lastFrameTime: number = Date.now();

  // ── Visibility toggles ──
  private showConstellations: boolean;
  private showGrid: boolean;
  private showPlanets: boolean;
  private showMoon: boolean;


  // ── Look-at animation ──
  private lookAtTarget: THREE.Vector3 | null = null;
  private lookAtStartPos: THREE.Vector3 | null = null;
  private lookAtProgress: number = 0;
  private lookAtStartFov: number = 60;
  private lookAtFov: number | null = null;
  private lookAtDuration: number = 1.0; // seconds
  private onLookAtComplete: (() => void) | null = null;

  // ── Star reveal ──
  private reveal: RevealState | null = null;
  private revealLineMaterial: LineMaterial | null = null;
  private fovTween: { from: number; to: number; start: number; duration: number } | null = null;

  // ── Star picking ──
  private raycaster: THREE.Raycaster = new THREE.Raycaster();
  private mouse: THREE.Vector2 = new THREE.Vector2();
  private enablePicking: boolean = false;
  private onStarClickCb: ((index: number, metadata: StarPickData | null) => void) | null = null;
  private onPlanetClickCb: ((planet: PlanetData) => void) | null = null;
  private starMetadata: StarPickData[] = [];
  private selectedStarIndex: number = -1;
  private isDragging: boolean = false;
  private mouseDownPos: THREE.Vector2 = new THREE.Vector2();

  // ── State ──
  private container: HTMLElement;
  private animationId: number = 0;
  private startTime: number = Date.now();
  private fov: number;
  private targetFov: number;
  private minFov: number;
  private maxFov: number;
  private limitingMagnitude: number;
  private location: ObserverLocation;
  private observationTime: Date;
  private catalog: StarCatalogData | null = null;
  private disposed: boolean = false;
  private isMobile: boolean = false;

  // ── Options ──
  private showAtmosphere: boolean;
  private showMilkyWay: boolean;

  // ── Immersive observer mode (opt-in, /sky-view) ──
  private immersive: boolean = false;
  private solar: SolarSystemLayer | null = null;
  private onBodyClickCb: ((name: string) => void) | null = null;
  /** Narrowest field allowed on empty sky (deeper only when a body is centred) */
  private baseMinFov: number = 0.5;
  private baseBloomStrength: number = 1.8;
  private celestialMatrix = new THREE.Matrix4();
  private intro: {
    start: number; dur: number;
    from: { alt: number; az: number }; to: { alt: number; az: number };
    fovFrom: number; fovTo: number;
  } | null = null;
  private introPending: boolean = false;
  private focus: {
    name: string; start: number; dur: number;
    from: { alt: number; az: number };
    fovFrom: number; fovTo: number; arrived: boolean;
    onArrive?: () => void;
  } | null = null;
  private pointerDownAt: THREE.Vector2 | null = null;

  constructor(options: SkyEngineOptions) {
    this.container = options.container;
    this.immersive = options.immersive ?? false;
    this.onBodyClickCb = options.onBodyClick ?? null;
    this.fov = options.fov ?? 60;
    this.targetFov = this.fov;
    // Immersive: absolute floor ~14″ so Jupiter/Saturn can fill the screen; see effectiveMinFov()
    this.minFov = options.minFov ?? (this.immersive ? 0.004 : 1);        // Deep zoom down to 1°
    this.maxFov = options.maxFov ?? 120;
    // Mobile: reduce star count significantly for GPU savings
    const isMobileInit = !options.forceHighQuality && typeof window !== 'undefined' && (window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent));
    this.limitingMagnitude = options.limitingMagnitude ?? (isMobileInit ? 5.5 : 7.0);
    this.location = options.location ?? { lat: 24.77, lon: 46.74 };
    this.observationTime = options.time ?? new Date();
    this.showAtmosphere = options.showAtmosphere ?? true;
    this.showMilkyWay = options.showMilkyWay ?? true;
    this.showConstellations = options.showConstellations ?? true;
    this.showConstellationArt = options.showConstellationArt ?? true;
    this.showGrid = options.showGrid ?? false;

    this.showPlanets = options.showPlanets ?? true;
    this.showMoon = options.showMoon ?? true;
    this.enablePicking = options.enablePicking ?? false;
    this.onStarClickCb = options.onStarClick ?? null;
    this.onPlanetClickCb = options.onPlanetClick ?? null;
    this.raycaster.params.Points = { threshold: 15 };

    if (this.immersive) {
      // The sky follows the real clock; the horizon is part of the scene
      this.showHorizon = true;
      this.realTimeMode = true;
      this.timeSpeed = 1;
    }

    this.init(options);
  }

  private init(options: SkyEngineOptions): void {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const isMobile = !options.forceHighQuality && (window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent));
    // Real device class (independent of forceHighQuality) — used for texture sizes & bloom resolution
    this.isMobile = window.innerWidth < 768 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio, 2);

    // ── Renderer ──
    this.renderer = new THREE.WebGLRenderer({
      antialias: !isMobile, // Disable AA on mobile for performance
      alpha: false,
      powerPreference: isMobile ? 'default' : 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(dpr);
    this.renderer.toneMapping = THREE.NoToneMapping; // We do our own
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    // ── Scene ──
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);

    // ── Camera (inside the celestial sphere looking out) ──
    // Immersive: near plane at 50 — everything lives at r ≥ 480, and true-scale
    // planets (Saturn ≈ 0.04 units at r = 497) need the depth precision.
    this.camera = new THREE.PerspectiveCamera(this.fov, w / h, this.immersive ? 50 : 0.1, 2000);
    this.camera.position.set(0, 0, 0.01);

    // ── Orbit Controls ──
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableZoom = false; // We handle zoom via FOV
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.25;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.target.set(0, 0, 0);
    this.controls.autoRotate = !this.immersive;
    this.controls.autoRotateSpeed = 0.15; // Very slow rotation
    if (this.immersive) {
      // Observer on the ground: look from 25° below the horizon up to the zenith
      this.controls.minPolarAngle = THREE.MathUtils.degToRad(65);
      this.controls.maxPolarAngle = Math.PI - 0.001;
      this.controls.dampingFactor = 0.08;
    }

    // ── Celestial sphere group (rotates with sidereal time) ──
    this.celestialSphere = new THREE.Group();
    this.scene.add(this.celestialSphere);

    // ── Build everything ──
    this.buildDeepSpaceBackground();
    this.buildStars();
    if (this.showMilkyWay) this.buildMilkyWay();
    if (this.showAtmosphere) this.buildAtmosphere();
    this.buildConstellations();
    if (this.showConstellationArt) this.buildConstellationArt();
    this.buildCosmicDust();
    this.buildNebulae();
    this.buildDSOs();
    if (this.immersive) this.buildLandscape();
    else this.buildHorizon();

    this.buildGrid();
    if (this.immersive) {
      // Deep-space panorama is an equatorial map → it must turn with the sky
      if (this.deepSpaceMesh) {
        this.scene.remove(this.deepSpaceMesh);
        this.celestialSphere.add(this.deepSpaceMesh);
      }
      this.solar = new SolarSystemLayer(Math.min(window.devicePixelRatio, 2));
      this.solar.setVisible(this.showPlanets);
      this.celestialSphere.add(this.solar.group);
    }
    this.buildPlanets();
    this.buildMoonDisc();
    this.buildMeteorSystem();
    this.buildLabelOverlay();
    this.buildPostProcessing(w, h, dpr, options);
    this.baseBloomStrength = this.bloomPass?.strength ?? 1.8;
    this.loadGalaxyTextures();

    if (this.immersive) {
      // Hold a dark, wide, high pose until startIntro() (called once stars are loaded)
      this.updateCelestialOrientation();
      this.setViewAltAz(70, 150);
      this.fov = this.targetFov = 100;
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
      this.sceneExposure = 0;
      this.targetExposure = 0;
      if (this.toneMapPass) this.toneMapPass.uniforms.exposure.value = 0;
      this.introPending = true;
      this.renderer.domElement.addEventListener('pointerdown', this.onImmersivePointerDown);
      this.renderer.domElement.addEventListener('pointermove', this.onImmersivePointerMove);
      this.renderer.domElement.addEventListener('pointerup', this.onImmersivePointerUp);
    } else if (this.moonData) {
      // ── Point camera at moon on first load ──
      const [mx, my, mz] = raDecToCartesian(this.moonData.ra, this.moonData.dec, 495);
      // Position camera opposite to moon direction so it faces the moon
      const moonDir = new THREE.Vector3(mx, my, mz).normalize();
      this.camera.position.copy(moonDir.clone().multiplyScalar(-0.01));
      this.camera.lookAt(0, 0, 0);
    }

    // ── Scroll zoom (changes FOV) ──
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: false });

    // ── Mobile touch zoom (pinch) ──
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStart, { passive: false });
    this.renderer.domElement.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.renderer.domElement.addEventListener('touchend', this.onTouchEnd, { passive: false });

    // ── Star picking ──
    if (this.enablePicking) {
      this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
      this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    }

    // ── Resize ──
    window.addEventListener('resize', this.onResize);

    // ── Start render loop ──
    this.animate();
  }

  // ═══════════════════════════════════════════════════════════════
  // STARS
  // ═══════════════════════════════════════════════════════════════

  private buildStars(): void {
    this.catalog = buildStarCatalog(this.limitingMagnitude);
    const { positions, colors, sizes, magnitudes, count } = this.catalog;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aMagnitude', new THREE.BufferAttribute(magnitudes, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: starVertexShader,
      fragmentShader: starFragmentShader,
      uniforms: {
        uFov: { value: this.fov },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uTime: { value: 0 },
        uLimitMag: { value: this.limitingMagnitude },
      },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.starPoints = new THREE.Points(geometry, material);
    this.celestialSphere.add(this.starPoints);
  }

  // ═══════════════════════════════════════════════════════════════
  // MILKY WAY — NASA Tycho panoramic texture with procedural fallback
  // ═══════════════════════════════════════════════════════════════

  private buildMilkyWay(): void {
    const geometry = new THREE.SphereGeometry(490, 64, 32);
    geometry.scale(-1, 1, 1); // Render inside

    // Photographic texture is applied later by loadGalaxyTextures() (progressive 2K → HD).
    // Start with procedural shader (instant render, no load wait)
    const proceduralMaterial = new THREE.ShaderMaterial({
      vertexShader: milkyWayVertexShader,
      fragmentShader: proceduralMilkyWayFragmentShader,
      uniforms: {
        uTime: { value: 0 },
      },
      side: THREE.FrontSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.milkyWayMesh = new THREE.Mesh(geometry, proceduralMaterial);
    // Rotate so the galactic plane aligns with the Milky Way band
    // Galactic north pole is at RA 12h51m, Dec +27.13°
    this.milkyWayMesh.rotation.x = -62.87 * (Math.PI / 180);
    this.milkyWayMesh.rotation.y = -(12.85 * 15) * (Math.PI / 180);
    this.milkyWayMesh.rotation.z = 33 * (Math.PI / 180);
    
    this.celestialSphere.add(this.milkyWayMesh);
  }

  // ═══════════════════════════════════════════════════════════════
  // ATMOSPHERE — Rayleigh + Mie scattering
  // ═══════════════════════════════════════════════════════════════

  private buildAtmosphere(): void {
    const geometry = new THREE.SphereGeometry(480, 32, 32);
    geometry.scale(-1, 1, 1);

    const sun = sunPosition(this.observationTime);
    const sunAltAz = equatorialToHorizontal(
      sun.ra, sun.dec,
      this.location.lat, this.location.lon,
      this.observationTime
    );

    // Convert sun alt/az to direction vector
    const altRad = sunAltAz.alt * (Math.PI / 180);
    const azRad = sunAltAz.az * (Math.PI / 180);
    const sunDir = new THREE.Vector3(
      Math.cos(altRad) * Math.sin(azRad),
      Math.sin(altRad),
      Math.cos(altRad) * Math.cos(azRad)
    );

    const material = new THREE.ShaderMaterial({
      vertexShader: atmosphereVertexShader,
      fragmentShader: atmosphereFragmentShader,
      uniforms: {
        uSunDirection: { value: sunDir },
        uSunIntensity: { value: 20.0 },
        uAtmosphereHeight: { value: 100000.0 },
        uGroundColor: { value: new THREE.Color(0x060612) },
      },
      side: THREE.FrontSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.atmosphereMesh = new THREE.Mesh(geometry, material);
    this.scene.add(this.atmosphereMesh);
  }

  // ═══════════════════════════════════════════════════════════════
  // DEEP SPACE BACKGROUND — Cinematic gradient + nebula + grain
  // ═══════════════════════════════════════════════════════════════

  private buildDeepSpaceBackground(): void {
    const geometry = new THREE.SphereGeometry(600, 64, 32);
    geometry.scale(-1, 1, 1); // Render inside — scale flip already makes faces visible from within

    const material = new THREE.ShaderMaterial({
      vertexShader: deepSpaceVertexShader,
      fragmentShader: deepSpaceFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uGalaxyTex: { value: null },
        uHasTexture: { value: 0.0 },
      },
      side: THREE.FrontSide,
      depthWrite: false,
    });

    this.deepSpaceMesh = new THREE.Mesh(geometry, material);
    this.scene.add(this.deepSpaceMesh);
  }

  // ═══════════════════════════════════════════════════════════════
  // GALAXY TEXTURES — progressive: light 2K preview, then HD swap
  // ═══════════════════════════════════════════════════════════════

  private loadGalaxyTextures(): void {
    const maxTex = this.renderer.capabilities.maxTextureSize;
    const hdUrl = !this.isMobile && maxTex >= 8192
      ? '/media/milkyway-8k.webp'
      : '/media/milkyway-4k.webp';
    const loader = new THREE.TextureLoader();
    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const load = (url: string, onDone?: () => void) => {
      loader.load(
        url,
        (texture) => {
          if (this.disposed) { texture.dispose(); return; }
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.ClampToEdgeWrapping;
          texture.anisotropy = anisotropy;
          this.applyGalaxyTexture(texture);
          onDone?.();
        },
        undefined,
        () => { onDone?.(); /* keep current texture / procedural fallback */ }
      );
    };

    load('/media/milkyway-2k.webp', this.isMobile ? undefined : () => load(hdUrl));
  }

  private applyGalaxyTexture(texture: THREE.Texture): void {
    const previous = this.milkyWayTexture;
    this.milkyWayTexture = texture;

    if (this.deepSpaceMesh) {
      const mat = this.deepSpaceMesh.material as THREE.ShaderMaterial;
      mat.uniforms.uGalaxyTex.value = texture;
      mat.uniforms.uHasTexture.value = 1.0;
    }

    if (this.milkyWayMesh) {
      const current = this.milkyWayMesh.material as THREE.ShaderMaterial;
      // The panorama is an equatorial map (RA = (0.5 - u)·24h): with the
      // inside-out sphere UVs that is exactly the celestial-sphere frame.
      this.milkyWayMesh.rotation.set(0, 0, 0);
      // Smooth the photo's pin-point stars only on the HD map (the 2K preview is already soft)
      const img = texture.image as { width?: number } | undefined;
      const bias = (img?.width ?? 0) >= 4096 ? 1.6 : 0.0;
      if (current.uniforms.uTexture) {
        current.uniforms.uTexture.value = texture;
        if (current.uniforms.uBias) current.uniforms.uBias.value = bias;
      } else {
        current.dispose();
        this.milkyWayMesh.material = new THREE.ShaderMaterial({
          vertexShader: milkyWayVertexShader,
          fragmentShader: milkyWayFragmentShader,
          uniforms: {
            uTexture: { value: texture },
            uBrightness: { value: 3.5 },
            uContrast: { value: 1.8 },
            uBias: { value: bias },
          },
          side: THREE.FrontSide,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
      }
    }

    if (previous && previous !== texture) previous.dispose();
  }

  // ═══════════════════════════════════════════════════════════════
  // CONSTELLATION LINES
  // ═══════════════════════════════════════════════════════════════

  private buildConstellations(): void {
    const { positions, count } = buildConstellationLines(498);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Alpha attribute: all lines same alpha
    const alphas = new Float32Array(count * 2);
    alphas.fill(1.0);
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: gridVertexShader,
      fragmentShader: gridFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color(0.12, 0.28, 0.55) }, // Subtle cool blue
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.constellationLines = new THREE.LineSegments(geometry, material);
    this.constellationLines.visible = this.showConstellations;
    this.celestialSphere.add(this.constellationLines);
  }

  // ═══════════════════════════════════════════════════════════════
  // CONSTELLATION ART — Dreamy mythological figure overlays
  // ═══════════════════════════════════════════════════════════════

  private buildConstellationArt(): void {
    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.constellationArtGroup = buildConstellationArtGroup(497, anisotropy);
    this.constellationArtGroup.visible = this.showConstellationArt;
    this.celestialSphere.add(this.constellationArtGroup);
  }

  private buildCosmicDust(): void {
    const count = this.isMobile ? 600 : 2000;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const R = 470;

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = R + (Math.random() - 0.5) * 60;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
      sizes[i] = 1.5 + Math.random() * 3.0;
      phases[i] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: dustVertexShader,
      fragmentShader: dustFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uFov: { value: this.fov },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.cosmicDust = new THREE.Points(geometry, material);
    this.celestialSphere.add(this.cosmicDust);
  }

  private buildNebulae(): void {
    this.nebulaGroup = new THREE.Group();
    const SPHERE_RADIUS = 492;

    const NEBULAE: { ra: number; dec: number; size: number; color: [number, number, number]; opacity: number }[] = [
      { ra: 5.59, dec: -5.39, size: 45, color: [0.8, 0.2, 0.3], opacity: 0.08 },
      { ra: 5.68, dec: -1.95, size: 55, color: [0.9, 0.3, 0.35], opacity: 0.06 },
      { ra: 18.31, dec: -13.78, size: 40, color: [0.9, 0.35, 0.25], opacity: 0.07 },
      { ra: 20.98, dec: 44.33, size: 60, color: [0.7, 0.15, 0.2], opacity: 0.05 },
      { ra: 10.73, dec: -59.87, size: 70, color: [0.9, 0.4, 0.2], opacity: 0.06 },
      { ra: 6.65, dec: -20.76, size: 35, color: [0.3, 0.5, 0.9], opacity: 0.06 },
      { ra: 0.78, dec: 61.25, size: 30, color: [0.6, 0.3, 0.7], opacity: 0.05 },
      { ra: 17.96, dec: -23.03, size: 50, color: [0.8, 0.5, 0.3], opacity: 0.07 },
    ];

    for (const neb of NEBULAE) {
      const [x, y, z] = raDecToCartesian(neb.ra, neb.dec, SPHERE_RADIUS);
      const geometry = new THREE.PlaneGeometry(neb.size, neb.size);
      const material = new THREE.ShaderMaterial({
        vertexShader: nebulaVertexShader,
        fragmentShader: nebulaFragmentShader,
        uniforms: {
          uColor: { value: new THREE.Color(neb.color[0], neb.color[1], neb.color[2]) },
          uOpacity: { value: neb.opacity },
          uTime: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      mesh.renderOrder = -2;
      this.nebulaGroup.add(mesh);
    }

    this.celestialSphere.add(this.nebulaGroup);
  }



  // ═══════════════════════════════════════════════════════════════
  // EQUATORIAL GRID
  // ═══════════════════════════════════════════════════════════════

  private buildGrid(): void {
    const R = 496;
    const segments: number[] = [];
    const alphas: number[] = [];
    const DEG = Math.PI / 180;

    // RA lines every 2 hours (30°)
    for (let raH = 0; raH < 24; raH += 2) {
      const raRad = raH * 15 * DEG;
      const isMajor = raH % 6 === 0;
      for (let d = -80; d < 80; d += 2) {
        const d1 = d * DEG;
        const d2 = (d + 2) * DEG;
        segments.push(
          -R * Math.cos(d1) * Math.cos(raRad), R * Math.sin(d1), R * Math.cos(d1) * Math.sin(raRad),
          -R * Math.cos(d2) * Math.cos(raRad), R * Math.sin(d2), R * Math.cos(d2) * Math.sin(raRad),
        );
        alphas.push(isMajor ? 1.0 : 0.5, isMajor ? 1.0 : 0.5);
      }
    }

    // Dec lines every 10°
    for (let decDeg = -80; decDeg <= 80; decDeg += 10) {
      const decRad = decDeg * DEG;
      const isMajor = decDeg === 0;
      const steps = 72;
      for (let i = 0; i < steps; i++) {
        const ra1 = (i / steps) * 360 * DEG;
        const ra2 = ((i + 1) / steps) * 360 * DEG;
        segments.push(
          -R * Math.cos(decRad) * Math.cos(ra1), R * Math.sin(decRad), R * Math.cos(decRad) * Math.sin(ra1),
          -R * Math.cos(decRad) * Math.cos(ra2), R * Math.sin(decRad), R * Math.cos(decRad) * Math.sin(ra2),
        );
        alphas.push(isMajor ? 1.0 : 0.4, isMajor ? 1.0 : 0.4);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segments), 3));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(alphas), 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: gridVertexShader,
      fragmentShader: gridFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color(0.2, 0.6, 0.3) }, // Green grid
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.gridLines = new THREE.LineSegments(geometry, material);
    this.gridLines.visible = this.showGrid;
    this.celestialSphere.add(this.gridLines);
  }

  // ═══════════════════════════════════════════════════════════════
  // PLANETS — Point sprites from VSOP87 positions
  // ═══════════════════════════════════════════════════════════════

  private buildPlanets(): void {
    this.updatePlanetPositions();
  }

  // ═══════════════════════════════════════════════════════════════
  // DSOs — Deep Sky Objects (Messier catalog)
  // ═══════════════════════════════════════════════════════════════

  private buildDSOs(): void {
    const catalog = DSO_CATALOG;
    const count = catalog.length;
    if (count === 0) return;

    const SPHERE_RADIUS = 496;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const dso = catalog[i];
      const [x, y, z] = raDecToCartesian(dso.ra, dso.dec, SPHERE_RADIUS);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const [r, g, b] = dsoColor(dso.type);
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;

      // Size: larger angular objects render bigger, scaled by magnitude
      const angularFactor = Math.max(1, Math.sqrt(dso.size / 10));
      const magFactor = Math.pow(10, -0.4 * (dso.mag - 4));
      sizes[i] = Math.max(4, Math.min(20, angularFactor * magFactor * 8));
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: dsoVertexShader,
      fragmentShader: dsoFragmentShader,
      uniforms: {
        uFov: { value: this.fov },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.dsoPoints = new THREE.Points(geometry, material);
    this.dsoPoints.visible = this.showDSOs;
    this.celestialSphere.add(this.dsoPoints);
  }

  // ═══════════════════════════════════════════════════════════════
  // HORIZON — Ground plane with gradient and compass labels
  // ═══════════════════════════════════════════════════════════════

  private buildHorizon(): void {
    // Large sphere below the horizon line
    const geometry = new THREE.SphereGeometry(485, 64, 32);
    geometry.scale(-1, 1, 1);

    const material = new THREE.ShaderMaterial({
      vertexShader: horizonVertexShader,
      fragmentShader: horizonFragmentShader,
      uniforms: {
        uHorizonColor: { value: new THREE.Color(0.04, 0.06, 0.12) },
        uGroundColor: { value: new THREE.Color(0.01, 0.01, 0.03) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    this.horizonMesh = new THREE.Mesh(geometry, material);
    this.horizonMesh.visible = this.showHorizon;
    this.scene.add(this.horizonMesh); // Scene not celestial sphere (horizon is fixed)
  }

  /** Immersive: terrain silhouette + extinction haze + real-Sun twilight (scene frame) */
  private buildLandscape(): void {
    const geometry = new THREE.SphereGeometry(485, 128, 64);
    geometry.scale(-1, 1, 1);
    const material = new THREE.ShaderMaterial({
      vertexShader: landscapeVertexShader,
      fragmentShader: landscapeFragmentShader,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(0, -1, 0) },
        uSunAlt: { value: -30 },
        uOpacity: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.FrontSide,
    });
    this.horizonMesh = new THREE.Mesh(geometry, material);
    this.horizonMesh.renderOrder = 90; // over stars, planets and the Moon (occludes what is below the ground)
    this.horizonMesh.frustumCulled = false;
    this.horizonMesh.visible = this.showHorizon;
    this.scene.add(this.horizonMesh);
  }

  // ═══════════════════════════════════════════════════════════════
  // IMMERSIVE — real orientation, view helpers, intro, focus
  // ═══════════════════════════════════════════════════════════════

  /** Orient the celestial sphere for the observer's latitude + local sidereal time */
  private updateCelestialOrientation(): void {
    const m = equatorialToHorizonMatrix(this.location.lat, lst(this.observationTime, this.location.lon));
    this.celestialMatrix.set(
      m[0], m[1], m[2], 0,
      m[3], m[4], m[5], 0,
      m[6], m[7], m[8], 0,
      0, 0, 0, 1,
    );
    this.celestialSphere.quaternion.setFromRotationMatrix(this.celestialMatrix);
    this.celestialSphere.updateMatrixWorld(true);
  }

  /** Point the camera at an altitude/azimuth (degrees, az from N through E) */
  private setViewAltAz(alt: number, az: number): void {
    const [x, y, z] = horizonVector(alt, az);
    this.camera.position.set(-x, -y, -z).multiplyScalar(0.01);
    this.camera.lookAt(0, 0, 0);
  }

  private viewAltAz(): { alt: number; az: number } {
    const d = new THREE.Vector3();
    this.camera.getWorldDirection(d);
    return vectorToAltAz(d.x, d.y, d.z);
  }

  /** World (horizontal) direction of an equatorial unit vector */
  private eqToWorld(v: THREE.Vector3, out = new THREE.Vector3()): THREE.Vector3 {
    return out.copy(v).applyQuaternion(this.celestialSphere.quaternion);
  }

  private static lerpAltAz(a: { alt: number; az: number }, b: { alt: number; az: number }, t: number) {
    let dAz = ((b.az - a.az + 540) % 360) - 180;
    if (Math.abs(dAz) > 179.9) dAz = 179.9;
    return { alt: a.alt + (b.alt - a.alt) * t, az: (a.az + dAz * t + 360) % 360 };
  }

  private static logLerp(a: number, b: number, t: number): number {
    return Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * t);
  }

  /** Narrowest FOV allowed right now: deep zoom only when a Solar-System body is centred */
  private effectiveMinFov(): number {
    if (!this.immersive) return this.minFov;
    let floor = this.baseMinFov;
    const look = new THREE.Vector3();
    this.camera.getWorldDirection(look);
    const lookEq = look.applyQuaternion(this.celestialSphere.quaternion.clone().invert());
    const hit = this.solar?.pick(lookEq, THREE.MathUtils.degToRad(Math.max(this.fov * 0.35, 0.02)), this.showMoon);
    if (hit) {
      const diamDeg = THREE.MathUtils.radToDeg(hit.angR * 2) * (hit.name === 'Saturn' ? 2.3 : 1);
      const fill = hit.name === 'Moon' ? 1.6 : 0.55; // Moon may overflow the screen (crater detail)
      floor = Math.min(floor, Math.max(this.minFov, diamDeg / fill));
    }
    return floor;
  }

  private bodyAltAz(name: string): { alt: number; az: number } | null {
    const b = this.solar?.getBody(name);
    if (!b) return null;
    const w = this.eqToWorld(b.dir);
    return vectorToAltAz(w.x, w.y, w.z);
  }

  /** Cinematic opening: exposure fade-in, wide → natural FOV, tilt down toward the brightest body */
  startIntro(): void {
    if (!this.immersive || this.disposed) return;
    this.introPending = false;
    if (this.lookAtTarget || this.reveal || this.focus) {
      this.targetExposure = 1.2;
      return;
    }
    let to = { alt: 22, az: 180 };
    let fovTo = 64;
    const candidates = ['Moon', 'Venus', 'Jupiter', 'Mars', 'Saturn'];
    for (const name of candidates) {
      if (name === 'Moon' && !this.showMoon) continue;
      const aa = this.bodyAltAz(name);
      // Frame the body in the upper part of the view while keeping the landscape in shot
      if (aa && aa.alt > 8) {
        to = { alt: THREE.MathUtils.clamp(aa.alt - 20, 14, 30), az: aa.az };
        if (aa.alt > 40) fovTo = 72;
        break;
      }
    }
    const from = { alt: 72, az: (to.az - 50 + 360) % 360 };
    this.intro = { start: performance.now() / 1000, dur: 6.2, from, to, fovFrom: 100, fovTo };
  }

  /** Stop the intro immediately (user took control) */
  private cancelIntro(): void {
    this.introPending = false;
    if (!this.intro) { if (this.immersive && this.targetExposure < 0.5 && !this.reveal) this.targetExposure = 1.2; return; }
    this.intro = null;
    this.targetFov = this.fov;
    this.targetExposure = 1.2;
  }

  private updateIntro(nowSec: number): void {
    const it = this.intro;
    if (!it) return;
    const t = Math.min(1, (nowSec - it.start) / it.dur);
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const aa = SkyEngine.lerpAltAz(it.from, it.to, ease);
    this.setViewAltAz(aa.alt, aa.az);
    this.fov = SkyEngine.logLerp(it.fovFrom, it.fovTo, 1 - Math.pow(1 - t, 2.4));
    this.targetFov = this.fov;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
    const te = Math.min(1, t / 0.55);
    this.sceneExposure = 1.2 * (1 - Math.pow(1 - te, 2));
    this.targetExposure = this.sceneExposure;
    if (this.toneMapPass) this.toneMapPass.uniforms.exposure.value = this.sceneExposure;
    if (t >= 1) {
      this.intro = null;
      this.targetExposure = 1.2;
    }
  }

  /**
   * Fly to a Solar-System body and zoom to its true size, then keep tracking it
   * (compensating Earth's rotation) until the user drags the sky.
   */
  focusBody(name: string, onArrive?: () => void): boolean {
    if (!this.immersive || !this.solar) return false;
    const b = this.solar.getBody(name);
    if (!b) return false;
    this.cancelIntro();
    this.clearReveal();
    this.lookAtTarget = null;
    this.fovTween = null;
    const diamDeg = THREE.MathUtils.radToDeg(b.angR * 2) * (name === 'Saturn' ? 2.3 : 1);
    const fovTo = Math.max(this.minFov, diamDeg / (name === 'Moon' ? 0.75 : 0.42));
    const from = this.viewAltAz();
    const ratio = Math.log(Math.max(this.fov, fovTo) / Math.min(this.fov, fovTo));
    this.focus = {
      name, start: performance.now() / 1000,
      dur: THREE.MathUtils.clamp(1.6 + ratio * 0.42, 1.6, 4.6),
      from, fovFrom: this.fov, fovTo, arrived: false, onArrive,
    };
    // Controls stay enabled (their update is skipped while focused) so a drag can take over at once
    this.controls.enabled = true;
    this.targetExposure = 1.2;
    return true;
  }

  /** Leave focus/tracking and zoom back out to the naked-eye sky */
  releaseFocus(zoomOut: boolean = true): void {
    if (!this.focus) return;
    this.focus = null;
    this.controls.enabled = true;
    if (zoomOut) this.targetFov = 64;
  }

  getFocusedBody(): string | null {
    return this.focus?.name ?? null;
  }

  private updateFocus(nowSec: number): void {
    const f = this.focus;
    if (!f || !this.solar) return;
    const target = this.bodyAltAz(f.name);
    if (!target) { this.releaseFocus(false); return; }
    if (!f.arrived) {
      const t = Math.min(1, (nowSec - f.start) / f.dur);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const aa = SkyEngine.lerpAltAz(f.from, target, Math.min(1, ease * 1.25));
      this.setViewAltAz(aa.alt, aa.az);
      // Zoom lags the pan: dive in once the body is roughly centred
      const z = THREE.MathUtils.smoothstep(t, 0.18, 1);
      this.fov = SkyEngine.logLerp(f.fovFrom, f.fovTo, z);
      this.targetFov = this.fov;
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
      if (t >= 1) {
        f.arrived = true;
        const cb = f.onArrive;
        f.onArrive = undefined;
        cb?.();
      }
    } else {
      // Tracking: keep the body centred while the sky turns
      this.setViewAltAz(target.alt, target.az);
    }
  }

  private onImmersivePointerDown = (e: PointerEvent): void => {
    this.pointerDownAt = new THREE.Vector2(e.clientX, e.clientY);
    this.cancelIntro();
  };

  private onImmersivePointerMove = (e: PointerEvent): void => {
    if (!this.pointerDownAt || !this.focus) return;
    if (e.buttons === 0) { this.pointerDownAt = null; return; } // hover, not a drag
    const dx = e.clientX - this.pointerDownAt.x;
    const dy = e.clientY - this.pointerDownAt.y;
    if (dx * dx + dy * dy > 36) this.releaseFocus(false); // the user grabs the sky
  };

  private onImmersivePointerUp = (): void => {
    this.pointerDownAt = null;
  };

  private updatePlanetPositions(): void {
    if (this.immersive) {
      // True-scale bodies are updated in place by SolarSystemLayer (see updateMoonPosition)
      this.planetData = planetPositions(this.observationTime);
      return;
    }
    // Remove old meshes
    if (this.planetGroup) {
      this.celestialSphere.remove(this.planetGroup);
      for (const m of this.planetMeshes) {
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach(mm => mm.dispose());
        else (m.material as THREE.Material).dispose();
      }
      this.planetMeshes = [];
      this.planetGroup = null;
    }
    // Also clean up legacy point sprite if present
    if (this.planetPoints) {
      this.celestialSphere.remove(this.planetPoints);
      this.planetPoints.geometry.dispose();
      (this.planetPoints.material as THREE.Material).dispose();
      this.planetPoints = null;
    }

    this.planetData = planetPositions(this.observationTime);
    const count = this.planetData.length;
    if (count === 0) return;

    this.planetGroup = new THREE.Group();
    this.planetGroup.visible = this.showPlanets;

    const SPHERE_RADIUS = 497;

    // Planet type map for shader
    const PLANET_TYPE: Record<string, number> = {
      Mercury: 0, Venus: 1, Mars: 2, Jupiter: 3, Saturn: 4, Uranus: 5, Neptune: 6,
    };

    // Secondary colors for richer shading
    const PLANET_SECONDARY: Record<string, [number, number, number]> = {
      Mercury: [0.45, 0.42, 0.40],
      Venus:   [0.95, 0.88, 0.65],
      Mars:    [0.65, 0.32, 0.18],
      Jupiter: [0.85, 0.75, 0.55],
      Saturn:  [0.90, 0.82, 0.60],
      Uranus:  [0.60, 0.78, 0.82],
      Neptune: [0.25, 0.35, 0.70],
    };

    // Compute sun direction for lighting
    const sun = sunPosition(this.observationTime);
    const [sx, sy, sz] = raDecToCartesian(sun.ra, sun.dec, 1);
    const sunDir = new THREE.Vector3(sx, sy, sz).normalize();

    for (let i = 0; i < count; i++) {
      const p = this.planetData[i];
      const [x, y, z] = raDecToCartesian(p.ra, p.dec, SPHERE_RADIUS);

      // Sphere size based on magnitude — brighter = bigger
      const flux = Math.pow(10, -0.4 * (p.mag + 1.5));
      const radius = Math.max(3, Math.min(16, Math.sqrt(flux) * 40));
      const segments = radius > 8 ? 48 : 32;

      const geom = new THREE.SphereGeometry(radius, segments, segments);
      const sec = PLANET_SECONDARY[p.name] ?? [p.color[0] * 0.8, p.color[1] * 0.8, p.color[2] * 0.8];
      const pType = PLANET_TYPE[p.name] ?? 2;

      const mat = new THREE.ShaderMaterial({
        vertexShader: planetSphereVertexShader,
        fragmentShader: planetSphereFragmentShader,
        uniforms: {
          uBaseColor: { value: new THREE.Color(p.color[0], p.color[1], p.color[2]) },
          uSecondColor: { value: new THREE.Color(sec[0], sec[1], sec[2]) },
          uPlanetType: { value: pType },
          uSunDir: { value: sunDir },
          uTime: { value: 0 },
        },
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);

      // Exclude from bloom (layer 1)
      mesh.layers.set(1);

      this.planetGroup.add(mesh);
      this.planetMeshes.push(mesh);

      // Saturn gets rings
      if (p.name === 'Saturn') {
        const ringGeom = new THREE.RingGeometry(radius * 1.4, radius * 2.4, 64);
        const ringMat = new THREE.ShaderMaterial({
          vertexShader: saturnRingVertexShader,
          fragmentShader: saturnRingFragmentShader,
          uniforms: {
            uSunDir: { value: sunDir },
          },
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.position.copy(mesh.position);
        ring.lookAt(0, 0, 0);
        // Tilt ring ~26.7° like real Saturn
        ring.rotateX(Math.PI * 0.5);
        ring.rotateZ(26.7 * Math.PI / 180);
        ring.layers.set(1);
        this.planetGroup.add(ring);
        this.planetMeshes.push(ring);
      }
    }

    this.celestialSphere.add(this.planetGroup);
  }

  // ═══════════════════════════════════════════════════════════════
  // MOON — Real textured 3D sphere (NASA LROC)
  // ═══════════════════════════════════════════════════════════════

  private buildMoonDisc(): void {
    // Load textures once
    const loader = new THREE.TextureLoader();
    this.moonTexture = loader.load('/media/moon-texture.jpg');
    this.moonDispMap = loader.load('/media/moon-displacement.jpg');

    // Create sphere geometry — noticeably larger than any star
    const geometry = new THREE.SphereGeometry(38, 64, 64);

    const material = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      map: this.moonTexture,
      displacementMap: this.moonDispMap,
      displacementScale: 0.06,
      bumpMap: this.moonDispMap,
      bumpScale: 0.04,
      reflectivity: 0,
      shininess: 0,
    });

    this.moonMesh = new THREE.Mesh(geometry, material);
    this.moonMesh.visible = this.showMoon;

    // Put moon on layer 1 so bloom (layer 0 only) doesn't brighten it
    this.moonMesh.layers.set(1);

    this.celestialSphere.add(this.moonMesh);

    // Directional light pointing at moon (follows sun direction for realistic phase)
    this.moonLight = new THREE.DirectionalLight(0xFFFFFF, 1);
    this.moonLight.layers.enable(1);
    this.celestialSphere.add(this.moonLight);

    // Hemisphere light — soft fill so the dark side isn't pure black (like CodePen reference)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.1);
    hemiLight.color.setHSL(0.6, 1, 0.6);
    hemiLight.groundColor.setHSL(0.095, 1, 0.75);
    hemiLight.layers.enable(1);
    this.celestialSphere.add(hemiLight);

    // Set initial position
    this.updateMoonPosition();
  }

  private updateMoonPosition(): void {
    if (!this.moonMesh) return;

    this.moonData = moonPosition(this.observationTime);
    const SPHERE_RADIUS = 495;

    if (this.immersive) {
      // True angular size, light from the real Sun direction (correct phase), no fake spin
      const [mx, my, mz] = raDecToCartesian(this.moonData.ra, this.moonData.dec, MOON_SPHERE_R);
      this.moonMesh.position.set(mx, my, mz);
      this.moonMesh.lookAt(0, 0, 0);
      this.moonMesh.rotation.x += Math.PI * 0.02;
      this.moonMesh.rotation.y += Math.PI * 1.5;
      const trueR = MOON_SPHERE_R * Math.tan((this.moonData.angularDiam * Math.PI / 180) / 2);
      this.moonMesh.scale.setScalar(trueR / 38);
      if (this.moonLight) {
        const sun = sunPosition(this.observationTime);
        const [sx, sy, sz] = raDecToCartesian(sun.ra, sun.dec, 1);
        this.moonLight.position.set(mx + sx * 60, my + sy * 60, mz + sz * 60);
        this.moonLight.target = this.moonMesh;
        this.moonLight.intensity = 3.4;
      }
      this.solar?.setTime(this.observationTime, this.moonData);
      return;
    }

    const [mx, my, mz] = raDecToCartesian(this.moonData.ra, this.moonData.dec, SPHERE_RADIUS);
    this.moonMesh.position.set(mx, my, mz);
    this.moonMesh.lookAt(0, 0, 0);

    // Orient the moon's visible face: tilt slightly so craters look natural
    this.moonMesh.rotation.x += Math.PI * 0.02;
    this.moonMesh.rotation.y += Math.PI * 1.54;

    // Point the directional light from the Sun toward the Moon
    // This creates the correct illuminated phase naturally
    if (this.moonLight) {
      const sun = sunPosition(this.observationTime);
      const [sx, sy, sz] = raDecToCartesian(sun.ra, sun.dec, SPHERE_RADIUS * 2);
      this.moonLight.position.set(sx, sy, sz);
      this.moonLight.target = this.moonMesh;
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // LABEL OVERLAY — CSS labels for planets, Moon, constellations
  // ═══════════════════════════════════════════════════════════════

  private buildLabelOverlay(): void {
    this.labelOverlay = document.createElement('div');
    this.labelOverlay.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:10;';
    this.container.style.position = 'relative';
    this.container.appendChild(this.labelOverlay);
  }

  private updateLabels(): void {
    if (!this.labelOverlay) return;
    this.labelOverlay.innerHTML = '';

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;

    // Project a 3D point to screen
    const project = (pos: THREE.Vector3, sceneFrame = false): { x: number; y: number; behind: boolean } => {
      const v = pos.clone();
      // Apply celestial sphere rotation
      if (!sceneFrame) v.applyMatrix4(this.celestialSphere.matrixWorld);
      // Immersive: anything below the ground is hidden (compass labels are in the scene frame)
      const underground = this.immersive && !sceneFrame && this.showHorizon && v.y < 0;
      v.project(this.camera);
      return {
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h,
        behind: v.z > 1 || underground,
      };
    };

    if (this.immersive) {
      const pxPerRad = (h / 2) / Math.tan(THREE.MathUtils.degToRad(this.fov) / 2);
      const LABEL_FONT = "'Inter','SF Pro Display','Segoe UI',system-ui,sans-serif";
      const placed: { x: number; y: number; hw: number }[] = [];
      const addBodyLabel = (dir: THREE.Vector3, angR: number, r: number, text: string, sub: string | null, tint: string) => {
        const scr = project(dir.clone().multiplyScalar(r));
        if (scr.behind || scr.x < -60 || scr.x > w + 60 || scr.y < -60 || scr.y > h + 60) return;
        let off = Math.max(12, angR * pxPerRad + 10);
        // Simple de-collision: stack labels of bodies that are close on screen
        const hw = text.length * 5.5 + 12;
        for (let guard = 0; guard < 6; guard++) {
          const y = scr.y + off;
          const clash = placed.some(p => Math.abs(p.x - scr.x) < p.hw + hw && Math.abs(p.y - y) < (sub ? 28 : 16));
          if (!clash) break;
          off += sub ? 28 : 16;
        }
        placed.push({ x: scr.x, y: scr.y + off, hw });
        const lbl = document.createElement('div');
        lbl.style.cssText = `position:absolute;left:${scr.x}px;top:${scr.y + off}px;transform:translateX(-50%);text-align:center;white-space:nowrap;font-family:${LABEL_FONT};pointer-events:none;text-shadow:0 0 10px rgba(0,0,0,0.9),0 0 2px rgba(0,0,0,0.9);`;
        const t = document.createElement('div');
        t.textContent = text;
        t.style.cssText = `color:rgba(${tint},0.92);font-size:11px;font-weight:500;letter-spacing:0.22em;text-transform:uppercase;`;
        lbl.appendChild(t);
        if (sub) {
          const s = document.createElement('div');
          s.textContent = sub;
          s.style.cssText = 'color:rgba(200,210,230,0.55);font-size:9.5px;letter-spacing:0.08em;margin-top:2px;';
          lbl.appendChild(s);
        }
        this.labelOverlay!.appendChild(lbl);
      };
      if (this.showPlanets && this.solar) {
        for (const p of this.planetData) {
          const b = this.solar.getBody(p.name);
          if (!b) continue;
          const nameFr = PLANET_PHYSICAL[p.name]?.nameFr ?? p.name;
          const sub = this.fov < 8 ? `${p.angularDiam.toFixed(1)}″ · mag ${p.mag.toFixed(1)}` : null;
          addBodyLabel(b.dir, b.angR, PLANET_SPHERE_R, nameFr, sub, '236,240,255');
        }
      }
      if (this.showMoon && this.moonData && this.solar) {
        const b = this.solar.getBody('Moon');
        if (b) {
          const sub = `${moonPhaseName(this.moonData.phase, this.moonData.illumination)} · ${Math.round(this.moonData.illumination * 100)} %`;
          addBodyLabel(b.dir, b.angR, MOON_SPHERE_R, 'Lune', sub, '240,242,250');
        }
      }
    }

    // Planet labels
    if (!this.immersive && this.showPlanets && this.planetData.length > 0) {
      for (const p of this.planetData) {
        const [x, y, z] = raDecToCartesian(p.ra, p.dec, 497);
        const scr = project(new THREE.Vector3(x, y, z));
        if (scr.behind || scr.x < -50 || scr.x > w + 50 || scr.y < -50 || scr.y > h + 50) continue;

        const lbl = document.createElement('div');
        lbl.textContent = `${p.symbol} ${p.name}`;
        lbl.style.cssText = `position:absolute;left:${scr.x}px;top:${scr.y - 18}px;transform:translateX(-50%);color:rgba(255,230,180,0.85);font-size:11px;font-weight:600;text-shadow:0 0 6px rgba(255,200,100,0.5);white-space:nowrap;font-family:monospace;`;
        this.labelOverlay!.appendChild(lbl);
      }
    }

    // Moon label
    if (!this.immersive && this.showMoon && this.moonData) {
      const [mx, my, mz] = raDecToCartesian(this.moonData.ra, this.moonData.dec, 495);
      const scr = project(new THREE.Vector3(mx, my, mz));
      if (!scr.behind && scr.x > -50 && scr.x < w + 50 && scr.y > -50 && scr.y < h + 50) {
        const phaseName = this.moonData.illumination < 0.05 ? 'New Moon'
          : this.moonData.illumination < 0.35 ? (this.moonData.phase < 0.5 ? 'Crescent' : 'Crescent')
          : this.moonData.illumination < 0.65 ? (this.moonData.phase < 0.5 ? 'First Quarter' : 'Last Quarter')
          : this.moonData.illumination < 0.95 ? 'Gibbous'
          : 'Full Moon';
        const lbl = document.createElement('div');
        lbl.textContent = `🌙 Moon · ${phaseName} · ${Math.round(this.moonData.illumination * 100)}%`;
        lbl.style.cssText = `position:absolute;left:${scr.x}px;top:${scr.y - 20}px;transform:translateX(-50%);color:rgba(220,220,200,0.9);font-size:11px;font-weight:600;text-shadow:0 0 8px rgba(200,200,180,0.5);white-space:nowrap;font-family:monospace;`;
        this.labelOverlay!.appendChild(lbl);
      }
    }

    // DSO labels (show when zoomed in enough)
    if (this.showDSOs && this.fov < 50) {
      for (const dso of DSO_CATALOG) {
        const [dx, dy, dz] = raDecToCartesian(dso.ra, dso.dec, 496);
        const scr = project(new THREE.Vector3(dx, dy, dz));
        if (scr.behind || scr.x < -50 || scr.x > w + 50 || scr.y < -50 || scr.y > h + 50) continue;

        const [cr, cg, cb] = dsoColor(dso.type);
        const lbl = document.createElement('div');
        lbl.textContent = dso.name || dso.id;
        lbl.style.cssText = `position:absolute;left:${scr.x}px;top:${scr.y + 10}px;transform:translateX(-50%);color:rgba(${Math.round(cr * 255)},${Math.round(cg * 255)},${Math.round(cb * 255)},0.75);font-size:9px;font-weight:500;white-space:nowrap;font-family:monospace;text-shadow:0 0 4px rgba(0,0,0,0.8);`;
        this.labelOverlay!.appendChild(lbl);
      }
    }

    // Compass cardinal direction labels (when horizon visible)
    if (this.immersive && this.showHorizon) {
      const dirsFr: [string, number][] = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]];
      for (const [label, azDeg] of dirsFr) {
        const [x, y, z] = horizonVector(-1.8, azDeg);
        const scr = project(new THREE.Vector3(x, y, z).multiplyScalar(480), true);
        if (scr.behind || scr.x < -20 || scr.x > w + 20 || scr.y < -20 || scr.y > h + 20) continue;
        const cardinal = label.length === 1;
        const lbl = document.createElement('div');
        lbl.textContent = label;
        const col = label === 'N' ? '255,214,170' : cardinal ? '226,232,245' : '170,182,205';
        lbl.style.cssText = `position:absolute;left:${scr.x}px;top:${scr.y}px;transform:translate(-50%,-50%);color:rgba(${col},${cardinal ? 0.9 : 0.55});font-size:${cardinal ? 13 : 10}px;font-weight:${cardinal ? 600 : 500};letter-spacing:0.28em;font-family:'Inter','SF Pro Display','Segoe UI',system-ui,sans-serif;text-shadow:0 0 10px rgba(0,0,0,0.95);white-space:nowrap;`;
        this.labelOverlay!.appendChild(lbl);
      }
    } else if (this.showHorizon) {
      const compassDirs: [string, number][] = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]];
      for (const [label, azDeg] of compassDirs) {
        const azRad = azDeg * (Math.PI / 180);
        const R = 480;
        const pos = new THREE.Vector3(
          R * Math.sin(azRad),
          -2, // Slightly below horizon
          R * Math.cos(azRad)
        );
        const scr = project(pos);
        if (scr.behind || scr.x < -20 || scr.x > w + 20 || scr.y < -20 || scr.y > h + 20) continue;

        const isCardinal = label.length === 1;
        const lbl = document.createElement('div');
        lbl.textContent = label;
        lbl.style.cssText = `position:absolute;left:${scr.x}px;top:${scr.y}px;transform:translateX(-50%);color:rgba(${isCardinal ? '255,200,100' : '180,160,120'},${isCardinal ? '0.85' : '0.5'});font-size:${isCardinal ? '13' : '10'}px;font-weight:${isCardinal ? '700' : '500'};white-space:nowrap;font-family:monospace;text-shadow:0 0 8px rgba(0,0,0,0.9);letter-spacing:2px;`;
        this.labelOverlay!.appendChild(lbl);
      }
    }

    // Constellation labels — positioned at the center of constellation art
    if (this.showConstellationArt && this.constellationArtGroup && this.fov > 15) {
      for (const child of this.constellationArtGroup.children) {
        const mesh = child as THREE.Mesh;
        const name = mesh.userData.constellationName as string | undefined;
        const center = mesh.userData.centerPosition as THREE.Vector3 | undefined;
        if (!name || !center) continue;

        const scr = project(center);
        if (scr.behind || scr.x < 0 || scr.x > w || scr.y < 0 || scr.y > h) continue;

        // Label alpha matches art opacity (gaze-proximity based)
        const id = mesh.userData.constellationId as string;
        const artAlpha = this.artOpacities.get(id) ?? 0;
        // Scale label visibility: visible once art is noticeable
        const labelAlpha = Math.min(1, artAlpha * 3) * 0.8;
        if (labelAlpha < 0.05) continue;

        const isHighlighted = this.highlightedConstellation === id;
        const fontSize = isHighlighted ? '12px' : '10px';
        const fontWeight = isHighlighted ? '500' : '400';

        const lbl = document.createElement('div');
        lbl.textContent = name;
        const labelColor = isHighlighted ? '255,244,228' : '205,220,255';
        lbl.style.cssText = `position:absolute;left:${scr.x}px;top:${scr.y + 8}px;transform:translateX(-50%);color:rgba(${labelColor},${labelAlpha.toFixed(2)});font-size:${fontSize};font-weight:${fontWeight};letter-spacing:0.42em;text-transform:uppercase;white-space:nowrap;font-family:'Inter','SF Pro Display','Segoe UI',system-ui,sans-serif;text-shadow:0 0 18px rgba(120,160,255,${isHighlighted ? '0.35' : '0.25'}),0 0 3px rgba(0,0,0,0.9);transition:opacity 0.3s;`;
        this.labelOverlay!.appendChild(lbl);
      }
    } else if (this.showConstellations && this.fov > 15) {
      // Fallback: show labels based on constellation lines when art is off
      for (const c of CONSTELLATIONS) {
        if (c.lines.length === 0) continue;
        const l = c.lines[0];
        const midRa = (l[0] + l[2]) / 2;
        const midDec = (l[1] + l[3]) / 2;
        const [cx, cy, cz] = raDecToCartesian(midRa, midDec, 498);
        const scr = project(new THREE.Vector3(cx, cy, cz));
        if (scr.behind || scr.x < 0 || scr.x > w || scr.y < 0 || scr.y > h) continue;

        const lbl = document.createElement('div');
        lbl.textContent = c.name;
        lbl.style.cssText = `position:absolute;left:${scr.x}px;top:${scr.y + 12}px;transform:translateX(-50%);color:rgba(200,215,255,0.55);font-size:11px;font-weight:300;letter-spacing:3px;text-transform:uppercase;white-space:nowrap;font-family:'Segoe UI',system-ui,-apple-system,sans-serif;text-shadow:0 0 12px rgba(100,140,255,0.4),0 0 4px rgba(0,0,0,0.9);`;
        this.labelOverlay!.appendChild(lbl);
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // POST-PROCESSING — Bloom + Tone Mapping
  // ═══════════════════════════════════════════════════════════════

  private buildPostProcessing(
    w: number, h: number, dpr: number,
    options: SkyEngineOptions
  ): void {
    const isMobile = !options.forceHighQuality && (window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent));

    const renderTarget = new THREE.WebGLRenderTarget(w * dpr, h * dpr, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });

    this.composer = new EffectComposer(this.renderer, renderTarget);

    // Camera sees both layer 0 (stars/sky) and layer 1 (moon)
    this.camera.layers.enable(0);
    this.camera.layers.enable(1);

    // Render pass
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Bloom pass — cinematic glow (stronger for premium feel)
    this.bloomScale = isMobile ? 0.5 : 1;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w * this.bloomScale, h * this.bloomScale),
      (options.bloomStrength ?? 1.8) * (isMobile ? 0.85 : 1),
      options.bloomRadius ?? 0.75,
      options.bloomThreshold ?? 0.15
    );
    this.composer.addPass(this.bloomPass);

    // Tone mapping pass (ACES Filmic)
    this.toneMapPass = new ShaderPass(toneMappingShader);
    this.toneMapPass.uniforms.exposure.value = 1.3;
    this.toneMapPass.uniforms.gamma.value = 2.2;
    this.composer.addPass(this.toneMapPass);

    // Vignette + chromatic aberration (cinematic framing)
    const vignettePass = new ShaderPass(vignetteShader);
    this.composer.addPass(vignettePass);
  }

  // ═══════════════════════════════════════════════════════════════
  // RENDER LOOP
  // ═══════════════════════════════════════════════════════════════

  private animate = (): void => {
    if (this.disposed) return;
    this.animationId = requestAnimationFrame(this.animate);

    const elapsed = (Date.now() - this.startTime) / 1000;
    const now = Date.now();
    const dt = now - this.lastFrameTime;
    this.lastFrameTime = now;

    // ── Time advancement (real-time / accelerated) ──
    if (this.realTimeMode && this.timeSpeed !== 0) {
      const ms = dt * this.timeSpeed;
      this.observationTime = new Date(this.observationTime.getTime() + ms);
      // Refresh celestial positions periodically (every ~500ms of real time)
      if (Math.floor(elapsed * 2) !== Math.floor((elapsed - 0.016) * 2)) {
        this.updatePlanetPositions();
        this.updateMoonPosition();
      }
    }

    // ── Immersive: real orientation (latitude + local sidereal time) ──
    if (this.immersive) {
      this.updateCelestialOrientation();
      if (this.introPending && elapsed > 6) this.startIntro(); // safety net if the UI never calls it
      const nowS = performance.now() / 1000; // same clock as intro/focus start times
      this.updateIntro(nowS);
      this.updateFocus(nowS);
    }

    // ── Smooth FOV zoom (cinematic ease) ──
    if (this.immersive && !this.lookAtTarget && !this.intro && !(this.focus && !this.focus.arrived)) {
      // Logarithmic ease — equal feel from 100° down to arc-seconds
      const floor = this.effectiveMinFov();
      if (this.targetFov < floor) this.targetFov = floor;
      if (Math.abs(Math.log(this.targetFov / this.fov)) > 0.0005) {
        this.fov = SkyEngine.logLerp(this.fov, this.targetFov, Math.min(1, (Math.min(dt, 100) / 1000) * 7));
        this.camera.fov = this.fov;
        this.camera.updateProjectionMatrix();
      }
      // 1:1 "grab the sky" drag at every zoom level
      this.controls.rotateSpeed = Math.max(0.00002, (this.fov / 360) * 1.05);
    } else if (!this.lookAtTarget) {
      const fovDiff = this.targetFov - this.fov;
      if (Math.abs(fovDiff) > 0.01) {
        this.fov += fovDiff * 0.08;
        this.camera.fov = this.fov;
        this.camera.updateProjectionMatrix();
        this.controls.rotateSpeed = 0.05 + (this.fov / this.maxFov) * 0.35;
      }
    }

    // Update controls (skip during look-at animation, intro and body tracking)
    if (!this.lookAtTarget && !this.intro && !this.focus) {
      this.controls.update();
    }

    // ── Look-at animation (smooth camera pan to target star) ──
    if (this.lookAtTarget && this.lookAtStartPos) {
      // Time-based (frame-rate independent); clamp dt so a background tab doesn't jump
      this.lookAtProgress = Math.min(1, this.lookAtProgress + Math.min(dt, 100) / 1000 / this.lookAtDuration);
      const t = this.lookAtProgress;
      // Ease-in-out cubic
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      // Get world position of target star (accounts for celestial sphere rotation)
      const worldTarget = this.lookAtTarget.clone()
        .applyMatrix4(this.celestialSphere.matrixWorld)
        .normalize();
      // Camera at -direction * 0.01 looks toward direction
      const targetCamPos = worldTarget.clone().multiplyScalar(-0.01);

      // Interpolate camera position along the sphere surface
      const newPos = this.lookAtStartPos.clone().lerp(targetCamPos, ease);
      newPos.normalize().multiplyScalar(0.01);
      this.camera.position.copy(newPos);
      this.camera.lookAt(0, 0, 0);

      // Smooth FOV zoom
      if (this.lookAtFov !== null) {
        this.fov = this.lookAtStartFov + (this.lookAtFov - this.lookAtStartFov) * ease;
        this.camera.fov = this.fov;
        this.camera.updateProjectionMatrix();
      }

      if (this.lookAtProgress >= 1) {
        // Animation complete — highlight star with selection ring
        this.buildSelectionRing(this.lookAtTarget.clone());
        this.lookAtTarget = null;
        this.lookAtStartPos = null;
        this.lookAtFov = null;
        this.controls.enabled = true;
        this.controls.rotateSpeed = 0.05 + (this.fov / this.maxFov) * 0.4;
        this.targetFov = this.fov;
        const cb = this.onLookAtComplete;
        this.onLookAtComplete = null;
        cb?.();
      }
    }

    // ── Scripted FOV tween (cinematic slow zoom after a reveal) ──
    if (this.fovTween && !this.lookAtTarget) {
      const t = Math.min(1, (now / 1000 - this.fovTween.start) / this.fovTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.fov = this.fovTween.from + (this.fovTween.to - this.fovTween.from) * ease;
      this.targetFov = this.fov;
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
      if (t >= 1) this.fovTween = null;
    }

    this.updateReveal(now / 1000, elapsed);

    // Update star uniforms
    const starMat = this.starPoints.material as THREE.ShaderMaterial;
    starMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uFov.value = this.fov;
    starMat.uniforms.uLimitMag.value = this.getLODMagnitude();
    if (this.dustPoints) {
      const dustMat = this.dustPoints.material as THREE.ShaderMaterial;
      dustMat.uniforms.uTime.value = elapsed;
      dustMat.uniforms.uFov.value = this.fov;
      dustMat.uniforms.uLimitMag.value = this.getLODMagnitude();
    }

    // Update deep space background
    if (this.deepSpaceMesh) {
      (this.deepSpaceMesh.material as THREE.ShaderMaterial).uniforms.uTime.value = elapsed;
    }

    // Update atmosphere sun position
    if (this.atmosphereMesh) {
      const sun = sunPosition(this.observationTime);
      const sunAltAz = equatorialToHorizontal(
        sun.ra, sun.dec,
        this.location.lat, this.location.lon,
        this.observationTime
      );
      const altRad = sunAltAz.alt * (Math.PI / 180);
      const azRad = sunAltAz.az * (Math.PI / 180);
      const mat = this.atmosphereMesh.material as THREE.ShaderMaterial;
      mat.uniforms.uSunDirection.value.set(
        Math.cos(altRad) * Math.sin(azRad),
        Math.sin(altRad),
        Math.cos(altRad) * Math.cos(azRad)
      );
    }

    if (this.immersive) {
      // Landscape: real Sun position drives twilight / daylight wash
      if (this.horizonMesh) {
        const sun = sunPosition(this.observationTime);
        const [sx, sy, sz] = raDecToCartesian(sun.ra, sun.dec, 1);
        const u = (this.horizonMesh.material as THREE.ShaderMaterial).uniforms;
        if (u.uSunDir) {
          const sw = this.eqToWorld(new THREE.Vector3(sx, sy, sz).normalize());
          (u.uSunDir.value as THREE.Vector3).copy(sw);
          u.uSunAlt.value = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(sw.y, -1, 1)));
        }
      }
      this.solar?.update(this.camera, this.celestialSphere, this.fov, this.container.clientHeight, this.showMoon);
      // Crisp discs at telescope zoom: bloom fades below ~3°
      if (this.bloomPass) {
        this.bloomPass.strength = this.baseBloomStrength * (0.04 + 0.96 * THREE.MathUtils.smoothstep(this.fov, 0.4, 4));
      }
    } else {
      // Slow moon self-rotation for life-like feel
      if (this.moonMesh && this.moonMesh.visible) {
        this.moonMesh.rotation.y += 0.0004;
      }

      // Sidereal rotation of celestial sphere
      // Earth rotates 360° in ~23h 56m = 86164.1s
      const siderealRate = (2 * Math.PI) / 86164.1;
      this.celestialSphere.rotation.y = elapsed * siderealRate * 10; // 10× speed for visual effect
    }

    // Update planet uTime for procedural animation
    if (this.planetGroup && this.planetGroup.visible) {
      for (const mesh of this.planetMeshes) {
        const mat = mesh.material as THREE.ShaderMaterial;
        if (mat.uniforms.uTime) mat.uniforms.uTime.value = elapsed;
      }
    }

    // Update DSO FOV uniform
    if (this.dsoPoints && this.dsoPoints.visible) {
      const dMat = this.dsoPoints.material as THREE.ShaderMaterial;
      dMat.uniforms.uFov.value = this.fov;
    }

    // Update cosmic dust
    if (this.cosmicDust) {
      const dustMat = this.cosmicDust.material as THREE.ShaderMaterial;
      dustMat.uniforms.uTime.value = elapsed;
      dustMat.uniforms.uFov.value = this.fov;
    }

    // Update nebulae
    if (this.nebulaGroup) {
      for (const child of this.nebulaGroup.children) {
        const mat = (child as THREE.Mesh).material as THREE.ShaderMaterial;
        if (mat.uniforms.uTime) mat.uniforms.uTime.value = elapsed;
      }
    }

    // Constellation art: gaze-proximity + tap highlight + FOV fade
    if (this.constellationArtGroup && this.constellationArtGroup.visible) {
      // FOV-based base visibility: visible at mid-range (20°–80°)
      let fovFactor = 0;
      if (this.fov > 15 && this.fov < 90) {
        const fadeIn  = Math.min(1, (this.fov - 15) / 15);
        const fadeOut = Math.min(1, (90 - this.fov) / 20);
        fovFactor = Math.min(fadeIn, fadeOut);
      }

      // Get camera look direction for gaze proximity
      const lookDir = new THREE.Vector3();
      this.camera.getWorldDirection(lookDir);
      // Transform lookDir into celestial sphere local space
      const invMatrix = new THREE.Matrix4().copy(this.celestialSphere.matrixWorld).invert();
      lookDir.transformDirection(invMatrix);

      const LERP_SPEED = 4.0; // ~250ms smooth transition (per second; dt is in ms)
      const lerpT = Math.min(1, (dt / 1000) * LERP_SPEED);

      for (const child of this.constellationArtGroup.children) {
        const mesh = child as THREE.Mesh;
        const id = mesh.userData.constellationId as string;
        const center = mesh.userData.centerPosition as THREE.Vector3 | undefined;

        // Compute gaze proximity: how close this constellation is to view center
        let gazeBoost = 0;
        if (center) {
          const centerDir = center.clone().normalize();
          const dot = lookDir.dot(centerDir);
          // Smoothstep: starts appearing at ~45° from center, full at ~15°
          gazeBoost = THREE.MathUtils.smoothstep(dot, 0.7, 0.96);
        }

        // Compute target opacity
        let targetOpacity: number;
        const isHighlighted = this.highlightedConstellation === id;
        if (isHighlighted) {
          // Tapped: figure materialises clearly, stars still visible through it
          targetOpacity = Math.max(fovFactor, 0.3) * 0.38;
        } else if (this.highlightedConstellation !== null) {
          // Others are invisible while one constellation is selected
          targetOpacity = 0;
        } else {
          // At rest: invisible; ghost-appears when you look directly at a constellation
          const gazeMax = 0.12;
          targetOpacity = fovFactor * gazeBoost * gazeMax;
        }

        // Smooth lerp towards target
        const currentOpacity = this.artOpacities.get(id) ?? 0;
        const newOpacity = currentOpacity + (targetOpacity - currentOpacity) * lerpT;
        this.artOpacities.set(id, newOpacity);
        setArtOpacity(mesh, newOpacity);
        setArtColor(mesh, isHighlighted ? ART_HIGHLIGHT : ART_STROKE);
      }
    }



    // Update labels (throttled to ~15fps for performance)
    if (Math.floor(elapsed * 15) !== Math.floor((elapsed - 0.016) * 15)) {
      this.updateLabels();
    }

    // Pulse selection ring
    if (this.selectionRing) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.5);
      (this.selectionRing.material as THREE.MeshBasicMaterial).opacity = pulse * 0.7;
      const scale = 1 + 0.12 * Math.sin(elapsed * 1.8);
      this.selectionRing.scale.set(scale, scale, scale);
    }

    // Update shooting stars
    this.updateMeteors(elapsed, dt);

    // Smooth exposure transition (cinematic scene dimming)
    if (this.toneMapPass) {
      const eDiff = this.targetExposure - this.sceneExposure;
      if (Math.abs(eDiff) > 0.001) {
        this.sceneExposure += eDiff * 0.04;
        this.toneMapPass.uniforms.exposure.value = this.sceneExposure;
      }
    }

    // Render with post-processing
    this.composer.render();
  };

  // ═══════════════════════════════════════════════════════════════
  // SHOOTING STARS (METEORS) — Realistic streaks with glowing trail
  // ═══════════════════════════════════════════════════════════════

  private buildMeteorSystem(): void {
    this.meteorGroup = new THREE.Group();
    this.meteorGroup.renderOrder = 100; // On top of everything
    this.scene.add(this.meteorGroup);
    // Schedule the first meteor 3–8s from now
    this.nextMeteorTime = 3 + Math.random() * 5;
  }

  /**
   * Immersive: start/end of a meteor radiating from a real shower radiant
   * (scene frame). Returns null if the radiant is too low.
   */
  private showerMeteorPath(radiantRa: number, radiantDec: number, r: number): [THREE.Vector3, THREE.Vector3] | null {
    const [x, y, z] = raDecToCartesian(radiantRa, radiantDec, 1);
    const rad = this.eqToWorld(new THREE.Vector3(x, y, z).normalize());
    if (rad.y < Math.sin(THREE.MathUtils.degToRad(5))) return null;
    for (let tries = 0; tries < 8; tries++) {
      // Random great-circle direction away from the radiant
      const axis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .cross(rad).normalize();
      if (axis.lengthSq() < 0.5) continue;
      const d0 = THREE.MathUtils.degToRad(12 + Math.random() * 45);
      const d1 = d0 + THREE.MathUtils.degToRad(6 + Math.random() * 16);
      const s = rad.clone().applyAxisAngle(axis, d0);
      const e = rad.clone().applyAxisAngle(axis, d1);
      if (s.y < 0.2 || e.y < 0.05) continue;
      return [s.multiplyScalar(r), e.multiplyScalar(r)];
    }
    return null;
  }

  private spawnMeteor(elapsed: number, path?: [THREE.Vector3, THREE.Vector3] | null): void {
    if (!this.meteorGroup) return;

    const r = 498;
    let startPos: THREE.Vector3;
    let endPos: THREE.Vector3;

    if (path) {
      [startPos, endPos] = path;
    } else if (this.immersive) {
      // Sporadic meteor (scene frame, East = −X)
      const az = Math.random() * 360;
      const alt = 15 + Math.random() * 55;
      const [sx, sy, sz] = horizonVector(alt, az);
      const [ex, ey, ez] = horizonVector(alt - 8 - Math.random() * 14, az + (Math.random() - 0.5) * 30);
      startPos = new THREE.Vector3(sx, sy, sz).multiplyScalar(r);
      endPos = new THREE.Vector3(ex, ey, ez).multiplyScalar(r);
    } else {
      // Random start position on the celestial sphere (above horizon)
      const az = Math.random() * 2 * Math.PI;
      const alt = 0.2 + Math.random() * 1.1; // ~12° to ~75° altitude

      startPos = new THREE.Vector3(
        r * Math.cos(alt) * Math.sin(az),
        r * Math.sin(alt),
        r * Math.cos(alt) * Math.cos(az)
      );

      // Streak direction: mostly downward with some lateral movement
      const lateralAngle = az + (Math.random() - 0.5) * 0.8;
      const dropAngle = alt - 0.3 - Math.random() * 0.5; // goes lower

      endPos = new THREE.Vector3(
        r * Math.cos(dropAngle) * Math.sin(lateralAngle),
        r * Math.sin(dropAngle),
        r * Math.cos(dropAngle) * Math.cos(lateralAngle)
      );
    }

    // Trail mesh — ribbon geometry with varying width
    const SEGMENTS = 32;
    const positions = new Float32Array(SEGMENTS * 2 * 3); // 2 vertices per segment (ribbon)
    const alphas = new Float32Array(SEGMENTS * 2);
    const indices: number[] = [];

    // Pre-compute trail positions along the path
    const tangent = endPos.clone().sub(startPos).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const perp = new THREE.Vector3().crossVectors(tangent, up).normalize();
    if (perp.lengthSq() < 0.01) perp.set(1, 0, 0);

    for (let i = 0; i < SEGMENTS; i++) {
      const t = i / (SEGMENTS - 1);
      const pos = startPos.clone().lerp(endPos, t).normalize().multiplyScalar(r);

      // Width: thick bright head, tapering thin tail
      const headWidth = 1.8;
      const tailWidth = 0.15;
      const width = headWidth * Math.pow(1 - t, 2.5) + tailWidth;

      const offset = perp.clone().multiplyScalar(width);
      const v0 = pos.clone().add(offset);
      const v1 = pos.clone().sub(offset);

      const idx = i * 2;
      positions[idx * 3] = v0.x;
      positions[idx * 3 + 1] = v0.y;
      positions[idx * 3 + 2] = v0.z;
      positions[(idx + 1) * 3] = v1.x;
      positions[(idx + 1) * 3 + 1] = v1.y;
      positions[(idx + 1) * 3 + 2] = v1.z;

      // Alpha: 1.0 at head (t=0), fading exponentially along tail
      const a = Math.pow(1 - t, 3.0);
      alphas[idx] = a;
      alphas[idx + 1] = a;
    }

    // Build triangle strip indices
    for (let i = 0; i < SEGMENTS - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
    geometry.setIndex(indices);

    const brightness = 0.6 + Math.random() * 0.4;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 0.0 },
        uBrightness: { value: brightness },
      },
      vertexShader: `
        attribute float alpha;
        varying float vAlpha;
        varying float vSegT;
        void main() {
          vAlpha = alpha;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform float uBrightness;
        varying float vAlpha;
        void main() {
          // Animated reveal: the head moves from start (t=0) to end (t=1)
          // Only show trail behind the head
          float headPos = uProgress;
          
          // Base alpha from geometry (head=1, tail fades)
          float a = vAlpha;
          
          // Motion: fade in as head passes, fade out after it's gone
          // Overall life cycle: appear → streak → fade away
          float fadeIn = smoothstep(0.0, 0.15, uProgress);
          float fadeOut = smoothstep(0.85, 1.0, uProgress);
          a *= fadeIn * (1.0 - fadeOut);
          
          // Bright white-blue head glow + warm orange-white tail
          float headGlow = pow(vAlpha, 6.0);
          vec3 headColor = vec3(1.0, 1.0, 1.0);         // Pure white head
          vec3 midColor  = vec3(0.8, 0.85, 1.0);         // Blue-white mid
          vec3 tailColor = vec3(1.0, 0.7, 0.3);          // Warm orange tail
          
          float tailT = 1.0 - vAlpha; // 0 at head, 1 at tail
          vec3 color = mix(headColor, midColor, smoothstep(0.0, 0.3, tailT));
          color = mix(color, tailColor, smoothstep(0.3, 0.9, tailT));
          
          // Add bright core at head
          float core = headGlow * 2.0;
          color += vec3(core);
          
          a *= uBrightness;
          
          if (a < 0.001) discard;
          gl_FragColor = vec4(color, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geometry, material);

    // Duration: 0.4–1.2 seconds
    const duration = 0.4 + Math.random() * 0.8;

    this.activeMeteors.push({
      mesh,
      startTime: elapsed,
      duration,
      startPos,
      endPos,
      brightness,
    });

    this.meteorGroup.add(mesh);
  }

  private updateMeteors(elapsed: number, dt: number): void {
    if (!this.meteorGroup || !this.showMeteors) return;

    // Spawn new meteors on schedule
    if (elapsed >= this.nextMeteorTime && this.immersive) {
      // Real radiants from the IMO table; cadence is compressed for the experience (artistic)
      const active = METEOR_SHOWERS
        .map(s => ({ s, st: showerStatus(s, this.observationTime) }))
        .filter(x => x.st.activity > 0.02);
      const weight = active.reduce((acc, x) => acc + x.st.activity * x.s.zhr, 0);
      let path: [THREE.Vector3, THREE.Vector3] | null = null;
      if (active.length > 0 && Math.random() < weight / (weight + 12)) {
        let pick = Math.random() * weight;
        const chosen = active.find(x => (pick -= x.st.activity * x.s.zhr) <= 0) ?? active[0];
        path = this.showerMeteorPath(chosen.s.ra, chosen.s.dec, 498);
      }
      // Only at night-ish: meteors are not seen in daylight
      const sunDir = (this.horizonMesh?.material as THREE.ShaderMaterial | undefined)?.uniforms?.uSunAlt?.value as number | undefined;
      if (sunDir === undefined || sunDir < -8) this.spawnMeteor(elapsed, path);
      const rate = 1 + weight / 30;
      this.nextMeteorTime = elapsed + (7 + Math.random() * 16) / rate;
    } else if (elapsed >= this.nextMeteorTime) {
      this.spawnMeteor(elapsed);
      // Next meteor: 5–20 seconds (random, occasional)
      this.nextMeteorTime = elapsed + 5 + Math.random() * 15;
    }

    // Update active meteors
    const toRemove: number[] = [];
    for (let i = 0; i < this.activeMeteors.length; i++) {
      const m = this.activeMeteors[i];
      const progress = (elapsed - m.startTime) / m.duration;

      if (progress >= 1.0) {
        // Remove expired meteor
        this.meteorGroup.remove(m.mesh);
        m.mesh.geometry.dispose();
        (m.mesh.material as THREE.Material).dispose();
        toRemove.push(i);
        continue;
      }

      // Animate the trail: move vertices along the path
      const mat = m.mesh.material as THREE.ShaderMaterial;
      mat.uniforms.uProgress.value = progress;

      // Animate position: shift the mesh along the streak path
      const geo = m.mesh.geometry;
      const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
      const alphaAttr = geo.getAttribute('alpha') as THREE.BufferAttribute;

      const SEGMENTS = posAttr.count / 2;
      const r = 498;

      // Compute perpendicular for ribbon width
      const tangent = m.endPos.clone().sub(m.startPos).normalize();
      const up = new THREE.Vector3(0, 1, 0);
      const perp = new THREE.Vector3().crossVectors(tangent, up).normalize();
      if (perp.lengthSq() < 0.01) perp.set(1, 0, 0);

      // Head position along the path
      const headT = progress;
      // Trail extends behind the head
      const trailLength = 0.15 + progress * 0.25; // Grows a bit then shrinks

      for (let s = 0; s < SEGMENTS; s++) {
        const segT = s / (SEGMENTS - 1);
        // Map segment to trail position behind head
        const pathT = headT - (1 - segT) * trailLength;

        if (pathT < 0 || pathT > 1) {
          // Off-path: hide this segment
          const idx = s * 2;
          alphaAttr.setX(idx, 0);
          alphaAttr.setX(idx + 1, 0);
          continue;
        }

        const pos = m.startPos.clone().lerp(m.endPos, pathT).normalize().multiplyScalar(r);

        // Width: thick at head, thin tail
        const localT = segT; // 0 = tail end, 1 = head
        const headWidth = 1.6;
        const tailWidth = 0.1;
        const width = headWidth * Math.pow(localT, 2.5) + tailWidth;

        const offset = perp.clone().multiplyScalar(width);
        const v0 = pos.clone().add(offset);
        const v1 = pos.clone().sub(offset);

        const idx = s * 2;
        posAttr.setXYZ(idx, v0.x, v0.y, v0.z);
        posAttr.setXYZ(idx + 1, v1.x, v1.y, v1.z);

        // Alpha: bright at head, fading toward tail
        const fadeout = progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : 1;
        const a = Math.pow(localT, 2.0) * fadeout;
        alphaAttr.setX(idx, a);
        alphaAttr.setX(idx + 1, a);
      }

      posAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
    }

    // Remove expired meteors (reverse order to preserve indices)
    for (let i = toRemove.length - 1; i >= 0; i--) {
      this.activeMeteors.splice(toRemove[i], 1);
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // LOD — Level of Detail based on FOV
  // ═══════════════════════════════════════════════════════════════

  private getLODMagnitude(): number {
    // Zoomed in → show fainter stars, zoomed out → limit bright stars
    if (this.immersive) {
      const f = THREE.MathUtils.clamp(this.fov, 1, this.maxFov);
      return 4.0 + (1 - (f - 1) / (this.maxFov - 1)) * 5.0;
    }
    const t = (this.fov - this.minFov) / (this.maxFov - this.minFov);
    return 4.0 + (1 - t) * 5.0; // range: 4.0 (wide) to 9.0 (deep zoom)
  }

  // ═══════════════════════════════════════════════════════════════
  // EVENT HANDLERS
  // ═══════════════════════════════════════════════════════════════

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    // Exponential zoom — targetFov is lerped in animate() for cinematic feel
    this.fovTween = null; // user takes over the zoom
    if (this.immersive) {
      this.cancelIntro();
      const zoomFactor = 1 + Math.sign(e.deltaY) * 0.14;
      this.targetFov = Math.max(this.effectiveMinFov(), Math.min(this.maxFov, this.targetFov * zoomFactor));
      return;
    }
    const zoomFactor = 1 + Math.sign(e.deltaY) * 0.08;
    this.targetFov = Math.max(this.minFov, Math.min(this.maxFov, this.targetFov * zoomFactor));
  };

  // ── Star Picking ──

  private onPointerDown = (e: PointerEvent): void => {
    this.isDragging = false;
    this.mouseDownPos.set(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent): void => {
    // Only pick if it wasn't a drag (orbit)
    const dx = e.clientX - this.mouseDownPos.x;
    const dy = e.clientY - this.mouseDownPos.y;
    if (dx * dx + dy * dy > 25) return; // dragged more than 5px

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    // Immersive: Solar-System bodies by angular proximity (true-scale discs are tiny)
    if (this.immersive && this.solar && this.onBodyClickCb) {
      const rayEq = this.raycaster.ray.direction.clone()
        .applyQuaternion(this.celestialSphere.quaternion.clone().invert());
      const radPerPx = THREE.MathUtils.degToRad(this.fov) / rect.height;
      const hit = this.solar.pick(rayEq, 16 * radPerPx, this.showMoon);
      if (hit) {
        const w = this.eqToWorld(hit.dir);
        if (w.y > -0.01) { // not hidden by the ground
          this.onBodyClickCb(hit.name);
          return;
        }
      }
      // Star pick tolerance in screen pixels, not a fixed 1.7° (deep zoom)
      this.raycaster.params.Points = { threshold: Math.max(0.01, 500 * radPerPx * 12) };
    }

    // Check planet clicks first (they are bigger targets)
    if (this.planetGroup && this.showPlanets && this.onPlanetClickCb) {
      // Raycaster needs to see layer 1 for planet meshes
      const origLayers = this.raycaster.layers.mask;
      this.raycaster.layers.enable(1);
      const planetHits = this.raycaster.intersectObjects(this.planetMeshes, false);
      this.raycaster.layers.mask = origLayers;
      if (planetHits.length > 0) {
        // Find which planetData index this mesh corresponds to
        const hitMesh = planetHits[0].object;
        // planetMeshes may include Saturn rings, so match by position against planetData
        let matchIdx = -1;
        for (let pi = 0; pi < this.planetData.length; pi++) {
          const pd = this.planetData[pi];
          const [px, py, pz] = raDecToCartesian(pd.ra, pd.dec, 497);
          const dist = hitMesh.position.distanceTo(new THREE.Vector3(px, py, pz));
          if (dist < 1) { matchIdx = pi; break; }
        }
        if (matchIdx >= 0) {
          const planet = this.planetData[matchIdx];
          // Compute Az/Alt for the planet
          const altAz = equatorialToHorizontal(
            planet.ra, planet.dec,
            this.location.lat, this.location.lon,
            this.observationTime
          );
          this.onPlanetClickCb({ ...planet, altAz } as unknown as PlanetData);
          return;
        }
      }
    }

    // Then check star clicks
    const intersections = this.raycaster.intersectObject(this.starPoints, false);
    if (intersections.length > 0) {
      const hit = intersections[0];
      const idx = hit.index ?? -1;
      if (idx >= 0) {
        this.setSelectedIndex(idx);
        const meta = this.starMetadata[idx] ?? null;
        if (meta) {
          const altAz = equatorialToHorizontal(
            meta.ra, meta.dec,
            this.location.lat, this.location.lon,
            this.observationTime
          );
          this.onStarClickCb?.(idx, { ...meta, altAz } as StarPickData);
        } else {
          this.onStarClickCb?.(idx, meta);
        }
      }
    }

    // Check constellation art clicks (toggle highlight on tap)
    if (this.showConstellationArt && this.constellationArtGroup) {
      const artHits = this.raycaster.intersectObjects(this.constellationArtGroup.children, false);
      if (artHits.length > 0) {
        const hitId = artHits[0].object.userData.constellationId as string;
        // Toggle: tap same constellation again to deselect
        this.highlightedConstellation = (this.highlightedConstellation === hitId) ? null : hitId;
      } else {
        // Tapped empty sky — deselect any highlighted constellation
        this.highlightedConstellation = null;
      }
    }
  };

  // ── Mobile Touch Zoom (Pinch) ──

  private getTouchDist(e: TouchEvent): number {
    const t0 = e.touches[0];
    const t1 = e.touches[1];
    const dx = t1.clientX - t0.clientX;
    const dy = t1.clientY - t0.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private onTouchStart = (e: TouchEvent): void => {
    if (e.touches.length === 2) {
      e.preventDefault();
      this.fovTween = null;
      this.isTouchZooming = true;
      this.lastPinchDist = this.getTouchDist(e);
    }
  };

  private onTouchMove = (e: TouchEvent): void => {
    if (e.touches.length === 2 && this.isTouchZooming) {
      e.preventDefault();
      const dist = this.getTouchDist(e);
      if (this.lastPinchDist > 0) {
        const ratio = this.lastPinchDist / dist; // >1 = pinch in (zoom out), <1 = spread (zoom in)
        const floor = this.immersive ? this.effectiveMinFov() : this.minFov;
        this.targetFov = Math.max(floor, Math.min(this.maxFov, this.targetFov * ratio));
      }
      this.lastPinchDist = dist;
    }
  };

  private onTouchEnd = (e: TouchEvent): void => {
    if (e.touches.length < 2) {
      this.isTouchZooming = false;
      this.lastPinchDist = 0;
    }
  };

  /** Build a pulsing selection ring around a star */
  private buildSelectionRing(position: THREE.Vector3): void {
    if (this.selectionRing) {
      this.celestialSphere.remove(this.selectionRing);
      this.selectionRing.geometry.dispose();
      (this.selectionRing.material as THREE.Material).dispose();
      this.selectionRing = null;
    }

    const ringGeometry = new THREE.RingGeometry(2.5, 5, 48);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.selectionRing = new THREE.Mesh(ringGeometry, ringMaterial);
    this.selectionRing.position.copy(position);
    // Orient ring to face center (face outward from the sphere)
    this.selectionRing.lookAt(0, 0, 0);
    this.celestialSphere.add(this.selectionRing);

    // Dim the rest of the scene for cinematic focus
    this.targetExposure = 0.65;
  }

  private onResize = (): void => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const dpr = Math.min(window.devicePixelRatio, 2);

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w * dpr, h * dpr);
    this.bloomPass?.resolution.set(w * this.bloomScale, h * this.bloomScale);
    this.revealLineMaterial?.resolution.set(w, h);
  };

  // ═══════════════════════════════════════════════════════════════
  // PUBLIC API
  // ═══════════════════════════════════════════════════════════════

  /** Update observer location */
  setLocation(lat: number, lon: number): void {
    this.location = { lat, lon };
  }

  /** Update observation time */
  setTime(date: Date): void {
    this.observationTime = date;
    // Refresh planet and moon positions for new time
    this.updatePlanetPositions();
    this.updateMoonPosition();
  }

  /** Set field of view */
  setFov(fov: number): void {
    this.fov = Math.max(this.minFov, Math.min(this.maxFov, fov));
    this.targetFov = this.fov;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
  }

  /** Get current FOV */
  getFov(): number {
    return this.fov;
  }

  /** Toggle atmosphere */
  setAtmosphere(show: boolean): void {
    if (this.atmosphereMesh) {
      this.atmosphereMesh.visible = show;
    }
  }

  /** Toggle Milky Way */
  setMilkyWay(show: boolean): void {
    if (this.milkyWayMesh) {
      this.milkyWayMesh.visible = show;
    }
  }

  /** Toggle constellation lines */
  setConstellations(show: boolean): void {
    this.showConstellations = show;
    if (this.constellationLines) {
      this.constellationLines.visible = show;
    }
  }

  /** Toggle constellation artwork overlays */
  setConstellationArt(show: boolean): void {
    this.showConstellationArt = show;
    if (show && !this.constellationArtGroup) {
      this.buildConstellationArt();
    }
    if (this.constellationArtGroup) {
      this.constellationArtGroup.visible = show;
    }
    if (!show) {
      this.highlightedConstellation = null;
      this.artOpacities.clear();
    }
  }



  /** Toggle equatorial grid */
  setGrid(show: boolean): void {
    this.showGrid = show;
    if (this.gridLines) {
      this.gridLines.visible = show;
    }
  }

  /** Toggle planets */
  setPlanets(show: boolean): void {
    this.showPlanets = show;
    this.solar?.setVisible(show);
    if (this.planetGroup) {
      this.planetGroup.visible = show;
    }
    if (this.planetPoints) {
      this.planetPoints.visible = show;
    }
  }

  /** Toggle Moon */
  setMoonVisible(show: boolean): void {
    this.showMoon = show;
    if (this.moonMesh) {
      this.moonMesh.visible = show;
    }
  }

  /** Get planet data */
  getPlanets(): PlanetData[] {
    return this.planetData;
  }

  /** Get moon data */
  getMoon(): MoonData | null {
    return this.moonData;
  }

  /** Update bloom strength */
  setBloom(strength: number, radius?: number, threshold?: number): void {
    if (!this.bloomPass) return;
    this.bloomPass.strength = strength;
    if (radius !== undefined) this.bloomPass.radius = radius;
    if (threshold !== undefined) this.bloomPass.threshold = threshold;
  }

  /** Look at a specific RA/Dec (instant) */
  lookAt(raHours: number, decDeg: number): void {
    const [x, y, z] = raDecToCartesian(raHours, decDeg, 100);
    this.camera.lookAt(x, y, z);
  }

  /**
   * Smoothly animate camera to look at a specific RA/Dec.
   * Optionally zoom to a given FOV. Places a selection ring on arrival.
   */
  animateToRaDec(raHours: number, decDeg: number, zoomFov?: number, durationSec: number = 1.0): void {
    const [x, y, z] = raDecToCartesian(raHours, decDeg, 500);
    this.lookAtTarget = new THREE.Vector3(x, y, z); // Local coords in celestial sphere
    this.lookAtProgress = 0;
    this.lookAtStartPos = this.camera.position.clone();
    this.lookAtStartFov = this.fov;
    this.lookAtFov = zoomFov ?? null;
    this.lookAtDuration = Math.max(0.2, durationSec);
    this.onLookAtComplete = null;
    this.fovTween = null;
    if (this.immersive) {
      this.cancelIntro();
      this.focus = null;
      this.lookAtStartFov = this.fov;
    }

    // Disable controls during animation to prevent interference
    this.controls.enabled = false;
    this.controls.autoRotate = false;
  }

  // ═══════════════════════════════════════════════════════════════
  // STAR REVEAL — "votre étoile" cinematic moment
  // ═══════════════════════════════════════════════════════════════

  /**
   * Cinematic reveal of a star: fly to it, draw its constellation in gold
   * segment by segment, burst of golden particles, breathing halo, then a
   * slow zoom-in. `onComplete` fires when the drawing is finished.
   */
  revealStar(opts: RevealOptions): void {
    this.clearReveal();
    if (this.immersive) { this.cancelIntro(); this.focus = null; }

    const [x, y, z] = raDecToCartesian(opts.ra, opts.dec, 500);
    const target = new THREE.Vector3(x, y, z);

    // Golden stick figure of the constellation (if we have line data for it)
    const abbr = opts.constellation ?? null;
    const def = abbr ? CONSTELLATIONS.find(c => c.abbr.toLowerCase() === abbr.toLowerCase()) : undefined;
    const segments: [THREE.Vector3, THREE.Vector3][] = (def?.lines ?? []).map(([ra1, d1, ra2, d2]) => {
      const a = raDecToCartesian(ra1, d1, 497);
      const b = raDecToCartesian(ra2, d2, 497);
      return [new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(b[0], b[1], b[2])];
    });

    // Light up the matching mythological figure, dim the others
    if (abbr && this.constellationArtGroup?.children.some(c => c.userData.constellationId === def?.abbr)) {
      this.highlightedConstellation = def!.abbr;
    }

    this.reveal = {
      target,
      segments,
      drawStart: -1,
      drawDuration: Math.min(3.5, Math.max(1.4, segments.length * 0.32)),
      lines: null,
      burst: null,
      halo: null,
      completed: false,
      cinematic: opts.fly ?? true,
      onComplete: opts.onComplete,
    };

    const fly = opts.fly ?? true;
    if (fly) {
      // Wide enough to see the whole constellation being drawn
      this.animateToRaDec(opts.ra, opts.dec, 32, 2.6);
      this.onLookAtComplete = () => this.startRevealDraw();
    } else {
      this.startRevealDraw();
    }
  }

  private startRevealDraw(): void {
    const r = this.reveal;
    if (!r || this.disposed) return;
    const now = performance.now() / 1000;
    r.drawStart = now;

    // Soft cinematic focus without killing the gold
    this.targetExposure = 0.95;

    const pixelRatio = Math.min(window.devicePixelRatio, 2);

    // ── Golden constellation lines (thick, anti-aliased, HDR → bloom) ──
    if (r.segments.length > 0) {
      this.revealLineMaterial = new LineMaterial({
        color: REVEAL_GOLD.getHex(),
        linewidth: this.isMobile ? 1.4 : 1.6,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      // LineMaterial clamps getHex() to 0..1 — push the HDR gold directly
      this.revealLineMaterial.color.copy(REVEAL_GOLD);
      this.revealLineMaterial.resolution.set(this.container.clientWidth, this.container.clientHeight);
      const geo = new LineSegmentsGeometry();
      geo.setPositions([0, 0, 0, 0, 0, 0]);
      r.lines = new LineSegments2(geo, this.revealLineMaterial);
      r.lines.frustumCulled = false;
      r.lines.renderOrder = 50;
      r.lines.visible = false;
      this.celestialSphere.add(r.lines);
    }

    // ── Particle burst: golden sparks spreading along the sky ──
    const COUNT = this.isMobile ? 140 : 260;
    const dirs = new Float32Array(COUNT * 3);
    const speeds = new Float32Array(COUNT);
    const sizes = new Float32Array(COUNT);
    const normal = r.target.clone().normalize();
    const tmp = new THREE.Vector3();
    for (let i = 0; i < COUNT; i++) {
      tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      tmp.addScaledVector(normal, -tmp.dot(normal)).normalize(); // tangent to the sphere
      dirs.set([tmp.x, tmp.y, tmp.z], i * 3);
      speeds[i] = 0.25 + Math.pow(Math.random(), 0.6) * 0.75;
      sizes[i] = 2 + Math.random() * (Math.random() < 0.15 ? 9 : 4);
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    burstGeo.setAttribute('aDir', new THREE.BufferAttribute(dirs, 3));
    burstGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    burstGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    const burstMat = new THREE.ShaderMaterial({
      vertexShader: burstVertexShader,
      fragmentShader: burstFragmentShader,
      uniforms: {
        uCenter: { value: r.target.clone().multiplyScalar(0.99) },
        uProgress: { value: 0 },
        uRadius: { value: 38 },
        uPixelRatio: { value: pixelRatio },
        uColor: { value: REVEAL_GOLD.clone() },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    r.burst = new THREE.Points(burstGeo, burstMat);
    r.burst.frustumCulled = false;
    r.burst.renderOrder = 60;
    this.celestialSphere.add(r.burst);

    // ── Breathing golden halo around the star ──
    const haloGeo = new THREE.BufferGeometry();
    haloGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(r.target.clone().multiplyScalar(0.99).toArray()), 3));
    const haloMat = new THREE.ShaderMaterial({
      vertexShader: haloVertexShader,
      fragmentShader: haloFragmentShader,
      uniforms: {
        uSize: { value: this.isMobile ? 64 : 84 },
        uPixelRatio: { value: pixelRatio },
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(1.0, 0.93, 0.82) },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    r.halo = new THREE.Points(haloGeo, haloMat);
    r.halo.frustumCulled = false;
    r.halo.renderOrder = 55;
    this.celestialSphere.add(r.halo);
  }

  private updateReveal(nowSec: number, elapsed: number): void {
    const r = this.reveal;
    if (!r || r.drawStart < 0) return;
    const t = nowSec - r.drawStart;

    // Lines: draw segment by segment, the current one growing from its start star
    if (r.lines && !r.completed) {
      const p = Math.min(1, t / r.drawDuration) * r.segments.length;
      const full = Math.floor(p);
      const frac = p - full;
      const arr: number[] = [];
      for (let i = 0; i < Math.min(full, r.segments.length); i++) {
        const [a, b] = r.segments[i];
        arr.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
      if (full < r.segments.length && frac > 0) {
        const [a, b] = r.segments[full];
        const m = a.clone().lerp(b, frac);
        arr.push(a.x, a.y, a.z, m.x, m.y, m.z);
      }
      if (arr.length > 0) {
        (r.lines.geometry as LineSegmentsGeometry).setPositions(arr);
        r.lines.visible = true;
      }
    }
    if (this.revealLineMaterial && r.completed) {
      // Gentle shimmer once drawn
      this.revealLineMaterial.opacity = 0.7 + 0.12 * Math.sin(elapsed * 1.3);
    }

    // Burst
    if (r.burst) {
      const mat = r.burst.material as THREE.ShaderMaterial;
      const bp = t / 2.4;
      mat.uniforms.uProgress.value = bp;
      if (bp >= 1) {
        this.celestialSphere.remove(r.burst);
        r.burst.geometry.dispose();
        mat.dispose();
        r.burst = null;
      }
    }

    // Halo: fade in, then breathe
    if (r.halo) {
      const mat = r.halo.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uOpacity.value = Math.min(1, t / 0.8);
    }

    if (!r.completed && t >= r.drawDuration) {
      r.completed = true;
      // Slow, cinematic final approach toward the star
      if (r.cinematic) {
        this.fovTween = { from: this.fov, to: Math.max(this.minFov, 24), start: nowSec, duration: 3.5 };
      }
      r.onComplete?.();
    }
  }

  /** Remove the reveal effects (lines, burst, halo) */
  clearReveal(): void {
    const r = this.reveal;
    if (!r) return;
    for (const obj of [r.lines, r.burst, r.halo]) {
      if (!obj) continue;
      this.celestialSphere.remove(obj);
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }
    if (this.onLookAtComplete) this.onLookAtComplete = null;
    this.revealLineMaterial = null;
    this.fovTween = null;
    this.highlightedConstellation = null;
    this.reveal = null;
  }

  /** Get star count */
  getStarCount(): number {
    return this.catalog?.count ?? 0;
  }

  /** Get camera look direction as azimuth (0-360°) and altitude (-90 to +90°) */
  getCameraDirection(): { az: number; alt: number } {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    if (this.immersive) return vectorToAltAz(dir.x, dir.y, dir.z); // East = −X (proper frame)
    // Convert from Three.js coordinates to alt/az
    const alt = Math.asin(dir.y) * (180 / Math.PI);
    const az = ((Math.atan2(dir.x, dir.z) * (180 / Math.PI)) + 360) % 360;
    return { az, alt };
  }

  /** Load stars from the API (replaces procedural catalog) */
  loadAPIStars(stars: StarPickData[]): void {
    // HYG row 0 is the Sun ("Sol", mag −26.7, RA 0h Dec 0°): it is not a fixed star.
    // No real star is brighter than Sirius (−1.46), so drop anything below −5.
    stars = stars.filter(s => s.mag > -5 && s.properName !== 'Sol');
    // Keep the faint procedural stars (fainter than the real catalog) as a
    // non-pickable background "star dust" layer, so the sky stays deep and rich.
    if (this.starPoints && !this.dustPoints && this.starMetadata.length === 0) {
      this.dustPoints = this.buildDustLayer(this.starPoints.geometry, 6.3);
      if (this.dustPoints) this.celestialSphere.add(this.dustPoints);
    }

    // Remove old star points
    if (this.starPoints) {
      this.celestialSphere.remove(this.starPoints);
      this.starPoints.geometry.dispose();
      (this.starPoints.material as THREE.Material).dispose();
    }

    this.starMetadata = stars;

    const count = stars.length;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const magnitudes = new Float32Array(count);
    const SPHERE_RADIUS = 500;

    for (let i = 0; i < count; i++) {
      const s = stars[i];
      const bv = spectToBV(s.spect || '');
      const [x, y, z] = raDecToCartesian(s.ra, s.dec, SPHERE_RADIUS);
      const [r, g, b] = bvToRGB(bv);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;

      const flux = Math.pow(10, -0.4 * (s.mag + 1.5));
      sizes[i] = Math.max(1.0, Math.min(28, Math.sqrt(flux) * 80));
      magnitudes[i] = s.mag;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aMagnitude', new THREE.BufferAttribute(magnitudes, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: starVertexShader,
      fragmentShader: starFragmentShader,
      uniforms: {
        uFov: { value: this.fov },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uTime: { value: 0 },
        uLimitMag: { value: this.limitingMagnitude },
      },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.starPoints = new THREE.Points(geometry, material);
    this.celestialSphere.add(this.starPoints);
    
    if (this.catalog) {
      this.catalog.count = count;
    }
  }

  /** Extract stars fainter than `minMag` from a star geometry into a background layer */
  private buildDustLayer(source: THREE.BufferGeometry, minMag: number): THREE.Points | null {
    const pos = source.getAttribute('position');
    const col = source.getAttribute('color');
    const size = source.getAttribute('aSize');
    const mag = source.getAttribute('aMagnitude');
    if (!pos || !col || !size || !mag) return null;

    const keep: number[] = [];
    for (let i = 0; i < mag.count; i++) if (mag.getX(i) > minMag) keep.push(i);
    if (keep.length === 0) return null;

    const n = keep.length;
    const positions = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    const sizes = new Float32Array(n);
    const magnitudes = new Float32Array(n);
    keep.forEach((src, i) => {
      positions.set([pos.getX(src), pos.getY(src), pos.getZ(src)], i * 3);
      colors.set([col.getX(src), col.getY(src), col.getZ(src)], i * 3);
      sizes[i] = size.getX(src);
      magnitudes[i] = mag.getX(src);
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aMagnitude', new THREE.BufferAttribute(magnitudes, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: starVertexShader,
      fragmentShader: starFragmentShader,
      uniforms: {
        uFov: { value: this.fov },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uTime: { value: 0 },
        uLimitMag: { value: this.limitingMagnitude },
      },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geometry, material);
    points.renderOrder = -2; // behind the real stars
    return points;
  }

  /** Set the selected star by index */
  setSelectedIndex(index: number): void {
    this.selectedStarIndex = index;
    if (index >= 0 && this.starPoints) {
      const positions = this.starPoints.geometry.getAttribute('position');
      const pos = new THREE.Vector3(
        positions.getX(index),
        positions.getY(index),
        positions.getZ(index)
      );
      this.buildSelectionRing(pos);
    } else if (this.selectionRing) {
      this.celestialSphere.remove(this.selectionRing);
      this.selectionRing = null;
    }
  }

  /** Clear star selection and restore scene brightness */
  clearSelection(): void {
    this.clearReveal();
    this.selectedStarIndex = -1;
    if (this.selectionRing) {
      this.celestialSphere.remove(this.selectionRing);
      this.selectionRing.geometry.dispose();
      (this.selectionRing.material as THREE.Material).dispose();
      this.selectionRing = null;
    }
    this.targetExposure = 1.2;
  }

  /** Get selected star index */
  getSelectedIndex(): number {
    return this.selectedStarIndex;
  }

  /** Get metadata for the selected star */
  getSelectedStar(): StarPickData | null {
    if (this.selectedStarIndex >= 0 && this.selectedStarIndex < this.starMetadata.length) {
      return this.starMetadata[this.selectedStarIndex];
    }
    return null;
  }

  /** Set auto-rotation on/off */
  setAutoRotate(enabled: boolean, speed?: number): void {
    this.controls.autoRotate = enabled;
    if (speed !== undefined) this.controls.autoRotateSpeed = speed;
  }

  /** Get auto-rotation state */
  getAutoRotate(): boolean {
    return this.controls.autoRotate;
  }

  // ── DSO Controls ──

  /** Toggle deep sky objects visibility */
  setDSOs(show: boolean): void {
    this.showDSOs = show;
    if (this.dsoPoints) {
      this.dsoPoints.visible = show;
    }
  }

  /** Get DSO catalog for search */
  getDSOCatalog(): DSOEntry[] {
    return DSO_CATALOG;
  }

  // ── Horizon Controls ──

  /** Toggle horizon/ground plane */
  setHorizon(show: boolean): void {
    this.showHorizon = show;
    if (this.horizonMesh) {
      this.horizonMesh.visible = show;
    }
  }

  // ── Time Controls ──

  /** Enable/disable real-time sky tracking */
  setRealTimeMode(enabled: boolean): void {
    this.realTimeMode = enabled;
    if (enabled && this.timeSpeed === 0) {
      this.timeSpeed = 1;
    }
  }

  /** Get real-time mode state */
  getRealTimeMode(): boolean {
    return this.realTimeMode;
  }

  /** Set time speed multiplier (1 = real-time, 60 = 1min/sec, 3600 = 1hr/sec) */
  setTimeSpeed(speed: number): void {
    this.timeSpeed = speed;
    if (speed !== 0) {
      this.realTimeMode = true;
    }
  }

  /** Get current time speed */
  getTimeSpeed(): number {
    return this.timeSpeed;
  }

  /** Get current observation time */
  getTime(): Date {
    return new Date(this.observationTime.getTime());
  }

  /** Advance time by a given amount of milliseconds */
  addTime(ms: number): void {
    this.observationTime = new Date(this.observationTime.getTime() + ms);
    this.updatePlanetPositions();
    this.updateMoonPosition();
  }

  /** Clean up everything */
  dispose(): void {
    this.clearReveal();
    this.disposed = true;
    cancelAnimationFrame(this.animationId);

    // Clean up meteors
    if (this.meteorGroup) {
      for (const child of this.meteorGroup.children) {
        (child as THREE.Mesh).geometry.dispose();
        ((child as THREE.Mesh).material as THREE.Material).dispose();
      }
      this.scene.remove(this.meteorGroup);
    }
    this.activeMeteors = [];

    // Clean up deep space background
    if (this.deepSpaceMesh) {
      this.scene.remove(this.deepSpaceMesh);
      this.deepSpaceMesh.geometry.dispose();
      (this.deepSpaceMesh.material as THREE.Material).dispose();
    }

    // Clean up moon textures
    if (this.moonTexture) this.moonTexture.dispose();
    if (this.moonDispMap) this.moonDispMap.dispose();

    // Clean up planet meshes
    for (const m of this.planetMeshes) {
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach(mm => mm.dispose());
      else (m.material as THREE.Material).dispose();
    }
    this.planetMeshes = [];

    // Clean up Milky Way texture
    if (this.milkyWayTexture) this.milkyWayTexture.dispose();

    // Clean up horizon
    if (this.horizonMesh) {
      this.scene.remove(this.horizonMesh);
      this.horizonMesh.geometry.dispose();
      (this.horizonMesh.material as THREE.Material).dispose();
    }

    this.solar?.dispose();
    this.solar = null;
    this.renderer.domElement.removeEventListener('pointerdown', this.onImmersivePointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.onImmersivePointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.onImmersivePointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('touchstart', this.onTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.onTouchMove);
    this.renderer.domElement.removeEventListener('touchend', this.onTouchEnd);
    window.removeEventListener('resize', this.onResize);

    this.controls.dispose();
    this.composer.dispose();
    this.renderer.dispose();

    // Remove label overlay
    if (this.labelOverlay && this.labelOverlay.parentElement) {
      this.labelOverlay.parentElement.removeChild(this.labelOverlay);
    }

    // Remove canvas from DOM
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }

    // Dispose geometries and materials
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        if (obj.material instanceof THREE.Material) {
          obj.material.dispose();
        }
      }
    });
  }
}
