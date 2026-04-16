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

import { buildStarCatalog, type StarCatalogData } from './catalog';
import {
  sunPosition,
  equatorialToHorizontal,
  raDecToCartesian,
  bvToRGB,
  spectToBV,
  planetPositions,
  moonPosition,
  type PlanetData,
  type MoonData,
} from './astro';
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
  gridVertexShader,
  gridFragmentShader,
  deepSpaceVertexShader,
  deepSpaceFragmentShader,
  dsoVertexShader,
  dsoFragmentShader,
  horizonVertexShader,
  horizonFragmentShader,
} from './shaders';
import { buildConstellationLines, CONSTELLATIONS } from './constellations';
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

export class SkyEngine {
  // ── Core Three.js ──
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private composer!: EffectComposer;
  private bloomPass!: UnrealBloomPass;

  // ── Objects ──
  private starPoints!: THREE.Points;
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
  private moonMesh: THREE.Mesh | null = null;
  private moonLight: THREE.DirectionalLight | null = null;
  private moonTexture: THREE.Texture | null = null;
  private moonDispMap: THREE.Texture | null = null;
  private constellationLines: THREE.LineSegments | null = null;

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

  // ── Star picking ──
  private raycaster: THREE.Raycaster = new THREE.Raycaster();
  private mouse: THREE.Vector2 = new THREE.Vector2();
  private enablePicking: boolean = false;
  private onStarClickCb: ((index: number, metadata: StarPickData | null) => void) | null = null;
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

  // ── Options ──
  private showAtmosphere: boolean;
  private showMilkyWay: boolean;

  constructor(options: SkyEngineOptions) {
    this.container = options.container;
    this.fov = options.fov ?? 60;
    this.targetFov = this.fov;
    this.minFov = options.minFov ?? 1;        // Deep zoom down to 1°
    this.maxFov = options.maxFov ?? 120;
    this.limitingMagnitude = options.limitingMagnitude ?? 7.0;
    this.location = options.location ?? { lat: 24.77, lon: 46.74 };
    this.observationTime = options.time ?? new Date();
    this.showAtmosphere = options.showAtmosphere ?? true;
    this.showMilkyWay = options.showMilkyWay ?? true;
    this.showConstellations = options.showConstellations ?? true;
    this.showGrid = options.showGrid ?? false;

    this.showPlanets = true;
    this.showMoon = true;
    this.enablePicking = options.enablePicking ?? false;
    this.onStarClickCb = options.onStarClick ?? null;
    this.raycaster.params.Points = { threshold: 8 };

    this.init(options);
  }

  private init(options: SkyEngineOptions): void {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const dpr = Math.min(window.devicePixelRatio, 2);

    // ── Renderer ──
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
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
    this.camera = new THREE.PerspectiveCamera(this.fov, w / h, 0.1, 2000);
    this.camera.position.set(0, 0, 0.01);

    // ── Orbit Controls ──
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableZoom = false; // We handle zoom via FOV
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.25;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.target.set(0, 0, 0);
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.15; // Very slow rotation

    // ── Celestial sphere group (rotates with sidereal time) ──
    this.celestialSphere = new THREE.Group();
    this.scene.add(this.celestialSphere);

    // ── Build everything ──
    this.buildDeepSpaceBackground();
    this.buildStars();
    if (this.showMilkyWay) this.buildMilkyWay();
    if (this.showAtmosphere) this.buildAtmosphere();
    this.buildConstellations();
    this.buildDSOs();
    this.buildHorizon();

    this.buildGrid();
    this.buildPlanets();
    this.buildMoonDisc();
    this.buildLabelOverlay();
    this.buildPostProcessing(w, h, dpr, options);

    // ── Point camera at moon on first load ──
    if (this.moonData) {
      const [mx, my, mz] = raDecToCartesian(this.moonData.ra, this.moonData.dec, 495);
      // Position camera opposite to moon direction so it faces the moon
      const moonDir = new THREE.Vector3(mx, my, mz).normalize();
      this.camera.position.copy(moonDir.clone().multiplyScalar(-0.01));
      this.camera.lookAt(0, 0, 0);
    }

    // ── Scroll zoom (changes FOV) ──
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: false });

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

    // Try loading the real NASA Tycho panoramic texture
    const loader = new THREE.TextureLoader();
    loader.load(
      '/media/milkyway-panorama.jpg',
      (texture) => {
        // Texture loaded — use photographic Milky Way
        this.milkyWayTexture = texture;
        texture.colorSpace = THREE.SRGBColorSpace;
        
        const material = new THREE.ShaderMaterial({
          vertexShader: milkyWayVertexShader,
          fragmentShader: milkyWayFragmentShader,
          uniforms: {
            uTexture: { value: texture },
            uBrightness: { value: 1.6 },
            uContrast: { value: 1.4 },
          },
          side: THREE.BackSide,
          transparent: true,
          depthWrite: false,
        });

        if (this.milkyWayMesh) {
          // Replace the procedural material with the texture one
          (this.milkyWayMesh.material as THREE.Material).dispose();
          this.milkyWayMesh.material = material;
        }
      },
      undefined,
      () => {
        // Texture load failed — keep procedural fallback (already set)
      }
    );

    // Start with procedural shader (instant render, no load wait)
    const proceduralMaterial = new THREE.ShaderMaterial({
      vertexShader: milkyWayVertexShader,
      fragmentShader: proceduralMilkyWayFragmentShader,
      uniforms: {
        uTime: { value: 0 },
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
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
      side: THREE.BackSide,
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
    geometry.scale(-1, 1, 1); // Render inside

    const material = new THREE.ShaderMaterial({
      vertexShader: deepSpaceVertexShader,
      fragmentShader: deepSpaceFragmentShader,
      uniforms: {
        uTime: { value: 0 },
      },
      side: THREE.BackSide,
      depthWrite: false,
    });

    this.deepSpaceMesh = new THREE.Mesh(geometry, material);
    this.scene.add(this.deepSpaceMesh);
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
        uColor: { value: new THREE.Color(0.15, 0.35, 0.65) }, // Soft blue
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
      side: THREE.BackSide,
    });

    this.horizonMesh = new THREE.Mesh(geometry, material);
    this.horizonMesh.visible = this.showHorizon;
    this.scene.add(this.horizonMesh); // Scene not celestial sphere (horizon is fixed)
  }

  private updatePlanetPositions(): void {
    // Remove old
    if (this.planetPoints) {
      this.celestialSphere.remove(this.planetPoints);
      this.planetPoints.geometry.dispose();
      (this.planetPoints.material as THREE.Material).dispose();
      this.planetPoints = null;
    }

    this.planetData = planetPositions(this.observationTime);
    const count = this.planetData.length;
    if (count === 0) return;

    const SPHERE_RADIUS = 497;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const p = this.planetData[i];
      const [x, y, z] = raDecToCartesian(p.ra, p.dec, SPHERE_RADIUS);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      colors[i * 3] = p.color[0];
      colors[i * 3 + 1] = p.color[1];
      colors[i * 3 + 2] = p.color[2];

      // Size based on magnitude (planets are bright → large)
      const flux = Math.pow(10, -0.4 * (p.mag + 1.5));
      sizes[i] = Math.max(8, Math.min(30, Math.sqrt(flux) * 100));
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: planetVertexShader,
      fragmentShader: planetFragmentShader,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uFov: { value: this.fov },
      },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.planetPoints = new THREE.Points(geometry, material);
    this.planetPoints.visible = this.showPlanets;
    this.celestialSphere.add(this.planetPoints);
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
    this.moonLight = new THREE.DirectionalLight(0xffffff, 1.5);
    this.moonLight.layers.enable(1);
    this.celestialSphere.add(this.moonLight);

    // Faint ambient so the dark side isn't pure black (earthshine)
    const ambient = new THREE.AmbientLight(0x111520, 0.15);
    ambient.layers.enable(1);
    this.celestialSphere.add(ambient);

    // Set initial position
    this.updateMoonPosition();
  }

  private updateMoonPosition(): void {
    if (!this.moonMesh) return;

    this.moonData = moonPosition(this.observationTime);
    const SPHERE_RADIUS = 495;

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
    const project = (pos: THREE.Vector3): { x: number; y: number; behind: boolean } => {
      const v = pos.clone();
      // Apply celestial sphere rotation
      v.applyMatrix4(this.celestialSphere.matrixWorld);
      v.project(this.camera);
      return {
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h,
        behind: v.z > 1,
      };
    };

    // Planet labels
    if (this.showPlanets && this.planetData.length > 0) {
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
    if (this.showMoon && this.moonData) {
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
    if (this.showHorizon) {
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

    // Constellation labels (only when zoomed out enough)
    if (this.showConstellations && this.fov > 15) {
      for (const c of CONSTELLATIONS) {
        // Use midpoint of first line as label position
        if (c.lines.length === 0) continue;
        const l = c.lines[0];
        const midRa = (l[0] + l[2]) / 2;
        const midDec = (l[1] + l[3]) / 2;
        const [cx, cy, cz] = raDecToCartesian(midRa, midDec, 498);
        const scr = project(new THREE.Vector3(cx, cy, cz));
        if (scr.behind || scr.x < 0 || scr.x > w || scr.y < 0 || scr.y > h) continue;

        const lbl = document.createElement('div');
        lbl.textContent = c.name;
        lbl.style.cssText = `position:absolute;left:${scr.x}px;top:${scr.y + 12}px;transform:translateX(-50%);color:rgba(100,160,255,0.55);font-size:10px;font-weight:500;text-transform:uppercase;letter-spacing:2px;white-space:nowrap;font-family:monospace;`;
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

    // Bloom pass (HDR glow)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      options.bloomStrength ?? 1.4,    // strength (cinematic but controlled)
      options.bloomRadius ?? 0.65,     // radius (tighter = less bleed)
      options.bloomThreshold ?? 0.2    // threshold (prevents bright-star washout)
    );
    this.composer.addPass(this.bloomPass);

    // Tone mapping pass (ACES Filmic)
    this.toneMapPass = new ShaderPass(toneMappingShader);
    this.toneMapPass.uniforms.exposure.value = 1.2;
    this.toneMapPass.uniforms.gamma.value = 2.2;
    this.composer.addPass(this.toneMapPass);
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

    // ── Smooth FOV zoom (cinematic ease) ──
    if (!this.lookAtTarget) {
      const fovDiff = this.targetFov - this.fov;
      if (Math.abs(fovDiff) > 0.01) {
        this.fov += fovDiff * 0.08;
        this.camera.fov = this.fov;
        this.camera.updateProjectionMatrix();
        this.controls.rotateSpeed = 0.05 + (this.fov / this.maxFov) * 0.35;
      }
    }

    // Update controls (skip during look-at animation)
    if (!this.lookAtTarget) {
      this.controls.update();
    }

    // ── Look-at animation (smooth camera pan to target star) ──
    if (this.lookAtTarget && this.lookAtStartPos) {
      this.lookAtProgress = Math.min(1, this.lookAtProgress + 0.018);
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
      }
    }

    // Update star uniforms
    const starMat = this.starPoints.material as THREE.ShaderMaterial;
    starMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uFov.value = this.fov;
    starMat.uniforms.uLimitMag.value = this.getLODMagnitude();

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

    // Slow moon self-rotation for life-like feel
    if (this.moonMesh && this.moonMesh.visible) {
      this.moonMesh.rotation.y += 0.0004;
    }

    // Sidereal rotation of celestial sphere
    // Earth rotates 360° in ~23h 56m = 86164.1s
    const siderealRate = (2 * Math.PI) / 86164.1;
    this.celestialSphere.rotation.y = elapsed * siderealRate * 10; // 10× speed for visual effect

    // Update planet FOV uniform
    if (this.planetPoints && this.planetPoints.visible) {
      const pMat = this.planetPoints.material as THREE.ShaderMaterial;
      pMat.uniforms.uFov.value = this.fov;
    }

    // Update DSO FOV uniform
    if (this.dsoPoints && this.dsoPoints.visible) {
      const dMat = this.dsoPoints.material as THREE.ShaderMaterial;
      dMat.uniforms.uFov.value = this.fov;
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
  // LOD — Level of Detail based on FOV
  // ═══════════════════════════════════════════════════════════════

  private getLODMagnitude(): number {
    // Zoomed in → show fainter stars, zoomed out → limit bright stars
    const t = (this.fov - this.minFov) / (this.maxFov - this.minFov);
    return 4.0 + (1 - t) * 5.0; // range: 4.0 (wide) to 9.0 (deep zoom)
  }

  // ═══════════════════════════════════════════════════════════════
  // EVENT HANDLERS
  // ═══════════════════════════════════════════════════════════════

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    // Exponential zoom — targetFov is lerped in animate() for cinematic feel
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

    // Need to account for celestialSphere rotation
    const intersections = this.raycaster.intersectObject(this.starPoints, false);
    if (intersections.length > 0) {
      const hit = intersections[0];
      const idx = hit.index ?? -1;
      if (idx >= 0) {
        this.setSelectedIndex(idx);
        const meta = this.starMetadata[idx] ?? null;
        this.onStarClickCb?.(idx, meta);
      }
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
    this.bloomPass.resolution.set(w, h);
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
  animateToRaDec(raHours: number, decDeg: number, zoomFov?: number): void {
    const [x, y, z] = raDecToCartesian(raHours, decDeg, 500);
    this.lookAtTarget = new THREE.Vector3(x, y, z); // Local coords in celestial sphere
    this.lookAtProgress = 0;
    this.lookAtStartPos = this.camera.position.clone();
    this.lookAtStartFov = this.fov;
    this.lookAtFov = zoomFov ?? null;

    // Disable controls during animation to prevent interference
    this.controls.enabled = false;
    this.controls.autoRotate = false;
  }

  /** Get star count */
  getStarCount(): number {
    return this.catalog?.count ?? 0;
  }

  /** Load stars from the API (replaces procedural catalog) */
  loadAPIStars(stars: StarPickData[]): void {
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
    this.disposed = true;
    cancelAnimationFrame(this.animationId);

    // Clean up deep space background
    if (this.deepSpaceMesh) {
      this.scene.remove(this.deepSpaceMesh);
      this.deepSpaceMesh.geometry.dispose();
      (this.deepSpaceMesh.material as THREE.Material).dispose();
    }

    // Clean up moon textures
    if (this.moonTexture) this.moonTexture.dispose();
    if (this.moonDispMap) this.moonDispMap.dispose();

    // Clean up Milky Way texture
    if (this.milkyWayTexture) this.milkyWayTexture.dispose();

    // Clean up horizon
    if (this.horizonMesh) {
      this.scene.remove(this.horizonMesh);
      this.horizonMesh.geometry.dispose();
      (this.horizonMesh.material as THREE.Material).dispose();
    }

    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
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
