/**
 * SkyEngine — Main Stellarium-quality 3D sky rendering engine
 *
 * - Celestial sphere with spherical projection
 * - Stars with magnitude-based size and B-V color (GLSL shaders)
 * - Procedural Milky Way with noise-based structure
 * - Atmospheric scattering (Rayleigh + Mie)
 * - HDR rendering with UnrealBloomPass
 * - ACESFilmic tone mapping
 * - Level-of-detail (LOD) based on FOV
 * - Smooth orbit controls for navigation
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

import { buildStarCatalog, type StarCatalogData } from './catalog';
import { sunPosition, equatorialToHorizontal, raDecToCartesian, bvToRGB, spectToBV } from './astro';
import {
  starVertexShader,
  starFragmentShader,
  atmosphereVertexShader,
  atmosphereFragmentShader,
  milkyWayVertexShader,
  proceduralMilkyWayFragmentShader,
} from './shaders';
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
    this.minFov = options.minFov ?? 5;
    this.maxFov = options.maxFov ?? 120;
    this.limitingMagnitude = options.limitingMagnitude ?? 7.0;
    this.location = options.location ?? { lat: 24.77, lon: 46.74 };
    this.observationTime = options.time ?? new Date();
    this.showAtmosphere = options.showAtmosphere ?? true;
    this.showMilkyWay = options.showMilkyWay ?? true;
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
    this.scene.background = new THREE.Color(0x000005);

    // ── Camera (inside the celestial sphere looking out) ──
    this.camera = new THREE.PerspectiveCamera(this.fov, w / h, 0.1, 2000);
    this.camera.position.set(0, 0, 0.01);

    // ── Orbit Controls ──
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableZoom = false; // We handle zoom via FOV
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.3;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 0, 0);
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.15; // Very slow rotation

    // ── Celestial sphere group (rotates with sidereal time) ──
    this.celestialSphere = new THREE.Group();
    this.scene.add(this.celestialSphere);

    // ── Build everything ──
    this.buildStars();
    if (this.showMilkyWay) this.buildMilkyWay();
    if (this.showAtmosphere) this.buildAtmosphere();
    this.buildPostProcessing(w, h, dpr, options);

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
  // MILKY WAY — Procedural (no texture needed)
  // ═══════════════════════════════════════════════════════════════

  private buildMilkyWay(): void {
    const geometry = new THREE.SphereGeometry(490, 64, 32);
    geometry.scale(-1, 1, 1); // Render inside

    // Rotate to align galactic plane with celestial coordinates
    // Galactic center ≈ RA 17h 45m, Dec -29° → rotate sphere accordingly
    const material = new THREE.ShaderMaterial({
      vertexShader: milkyWayVertexShader,
      fragmentShader: proceduralMilkyWayFragmentShader,
      uniforms: {
        uTime: { value: 0 },
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });

    this.milkyWayMesh = new THREE.Mesh(geometry, material);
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

    // Render pass
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Bloom pass (HDR glow)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      options.bloomStrength ?? 0.8,    // strength
      options.bloomRadius ?? 0.4,      // radius
      options.bloomThreshold ?? 0.6    // threshold
    );
    this.composer.addPass(this.bloomPass);

    // Tone mapping pass (ACES Filmic)
    const toneMapPass = new ShaderPass(toneMappingShader);
    toneMapPass.uniforms.exposure.value = 1.2;
    toneMapPass.uniforms.gamma.value = 2.2;
    this.composer.addPass(toneMapPass);
  }

  // ═══════════════════════════════════════════════════════════════
  // RENDER LOOP
  // ═══════════════════════════════════════════════════════════════

  private animate = (): void => {
    if (this.disposed) return;
    this.animationId = requestAnimationFrame(this.animate);

    const elapsed = (Date.now() - this.startTime) / 1000;

    // Update controls
    this.controls.update();

    // Update star uniforms
    const starMat = this.starPoints.material as THREE.ShaderMaterial;
    starMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uFov.value = this.fov;
    starMat.uniforms.uLimitMag.value = this.getLODMagnitude();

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

    // Sidereal rotation of celestial sphere
    // Earth rotates 360° in ~23h 56m = 86164.1s
    const siderealRate = (2 * Math.PI) / 86164.1;
    this.celestialSphere.rotation.y = elapsed * siderealRate * 10; // 10× speed for visual effect

    // Pulse selection ring
    if (this.selectionRing) {
      const pulse = 0.6 + 0.4 * Math.sin(elapsed * 3);
      (this.selectionRing.material as THREE.MeshBasicMaterial).opacity = pulse;
      const scale = 1 + 0.15 * Math.sin(elapsed * 2);
      this.selectionRing.scale.set(scale, scale, scale);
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
    return 4.0 + (1 - t) * 3.0; // range: 4.0 (wide) to 7.0 (zoomed)
  }

  // ═══════════════════════════════════════════════════════════════
  // EVENT HANDLERS
  // ═══════════════════════════════════════════════════════════════

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const delta = e.deltaY * 0.01;
    this.fov = Math.max(this.minFov, Math.min(this.maxFov, this.fov + delta));
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
    
    // Adjust rotate speed based on zoom
    this.controls.rotateSpeed = 0.1 + (this.fov / this.maxFov) * 0.4;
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

    const ringGeometry = new THREE.RingGeometry(3, 4.5, 32);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });

    this.selectionRing = new THREE.Mesh(ringGeometry, ringMaterial);
    this.selectionRing.position.copy(position);
    // Orient ring to face center (face outward from the sphere)
    this.selectionRing.lookAt(0, 0, 0);
    this.celestialSphere.add(this.selectionRing);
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
  }

  /** Set field of view */
  setFov(fov: number): void {
    this.fov = Math.max(this.minFov, Math.min(this.maxFov, fov));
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

  /** Update bloom strength */
  setBloom(strength: number, radius?: number, threshold?: number): void {
    this.bloomPass.strength = strength;
    if (radius !== undefined) this.bloomPass.radius = radius;
    if (threshold !== undefined) this.bloomPass.threshold = threshold;
  }

  /** Look at a specific RA/Dec */
  lookAt(raHours: number, decDeg: number): void {
    const [x, y, z] = raDecToCartesian(raHours, decDeg, 100);
    this.camera.lookAt(x, y, z);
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

  /** Clean up everything */
  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animationId);

    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);

    this.controls.dispose();
    this.composer.dispose();
    this.renderer.dispose();

    // Remove canvas from DOM
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }

    // Dispose geometries and materials
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        if (obj.material instanceof THREE.Material) {
          obj.material.dispose();
        }
      }
    });
  }
}
