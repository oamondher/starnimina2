/**
 * Sky Engine — GLSL Shaders
 *
 * Star rendering: magnitude-based sizing, B-V color, glow falloff
 * Atmosphere: Rayleigh + Mie scattering
 * Milky Way: equirectangular projection
 */

// ═══════════════════════════════════════════════════════════════
// STAR SHADERS — Point sprites with glow
// ═══════════════════════════════════════════════════════════════

export const starVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aMagnitude;
  
  varying vec3 vColor;
  varying float vMagnitude;
  varying float vPointSize;
  
  uniform float uFov;         // Current field of view in degrees
  uniform float uPixelRatio;  // Device pixel ratio
  uniform float uTime;        // For twinkling
  uniform float uLimitMag;    // Limiting magnitude
  
  void main() {
    vColor = color;
    vMagnitude = aMagnitude;
    
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    // Magnitude-based size with FOV zoom
    float baseFov = 60.0;
    float zoomFactor = baseFov / max(uFov, 1.0);
    
    // Logarithmic flux → visual size
    float flux = pow(10.0, -0.4 * (aMagnitude + 1.5));
    float rawSize = sqrt(flux) * 42.0 * zoomFactor;
    // Cap maximum size — keep stars realistic (smaller than moon)
    float size = max(1.5, min(rawSize, 18.0 * zoomFactor));
    
    // Scintillation (twinkling) — multi-octave for organic feel
    float twinkleStrength = smoothstep(0.0, 4.5, aMagnitude) * 0.35;
    float phase1 = uTime * 1.7 + position.x * 13.0 + position.y * 7.0;
    float phase2 = uTime * 2.9 + position.x * 5.0 + position.z * 11.0;
    float phase3 = uTime * 0.8 + position.y * 9.0 + position.z * 3.0;
    float twinkle = 1.0 - twinkleStrength * (
      0.35 * sin(phase1) + 0.25 * sin(phase2) + 0.15 * sin(phase3)
    );
    
    size *= twinkle;
    
    // Fade stars near limiting magnitude
    float fade = smoothstep(uLimitMag, uLimitMag - 2.0, aMagnitude);
    size *= fade;
    
    vPointSize = size * uPixelRatio;
    gl_PointSize = vPointSize;
  }
`;

export const starFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vMagnitude;
  varying float vPointSize;
  
  uniform float uLimitMag;
  uniform float uTime;
  
  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center) * 2.0;
    
    if (dist > 1.0) discard;
    
    // ── Multi-layer cinematic glow ──
    
    // Core: bright center (tight Gaussian)
    float core = exp(-dist * dist * 22.0);
    
    // Inner halo: soft colored glow
    float innerHalo = exp(-dist * dist * 5.5) * 0.35;
    
    // Outer corona: subtle extended glow
    float corona = exp(-dist * dist * 1.5) * 0.05;
    
    // ── Animated flicker (subtle organic twinkling) ──
    float t = uTime;
    float flicker = 1.0
      - 0.06 * sin(t * 1.7 + vMagnitude * 4.1 + gl_FragCoord.x * 0.013)
      - 0.04 * sin(t * 2.9 + vMagnitude * 7.3 + gl_FragCoord.y * 0.011)
      - 0.03 * sin(t * 0.8 + vMagnitude * 2.0);
    float flickerMix = smoothstep(0.0, 5.0, vMagnitude);
    flicker = mix(1.0, flicker, flickerMix);
    
    // ── Subtle diffraction spikes for brightest stars only ──
    float spikes = 0.0;
    if (vMagnitude < 0.5 && vPointSize > 5.0) {
      float spikeStrength = min(smoothstep(0.5, -1.0, vMagnitude), 1.0) * 0.12;
      float angle = atan(center.y, center.x);
      float spike4 = pow(abs(cos(angle * 2.0)), 60.0);
      float spike4b = pow(abs(sin(angle * 2.0)), 60.0) * 0.15;
      spikes = (spike4 + spike4b) * spikeStrength * (1.0 - dist * 0.85);
    }
    
    float brightness = (core + innerHalo + corona + spikes) * flicker;
    
    // ── Color: white-hot core → B-V colored halo → cooler corona ──
    vec3 hotWhite = vec3(1.0, 0.98, 0.96);
    vec3 coreColor = mix(hotWhite, vColor, 0.15);
    vec3 haloColor = vColor;
    vec3 coronaColor = mix(vColor, vec3(0.7, 0.75, 1.0), 0.15);
    
    vec3 finalColor = coreColor * core
                    + haloColor * innerHalo
                    + coronaColor * corona
                    + hotWhite * spikes * 0.4;
    
    // Magnitude-based overall brightness
    float magBrightness = smoothstep(uLimitMag, -1.5, vMagnitude);
    
    // HDR: gentle boost for bright stars — keep realistic
    float brightFactor = smoothstep(3.0, -1.5, vMagnitude);  // 0..1 range
    float hdrMultiplier = 1.0 + brightFactor * 0.7;           // max 1.7x — subtle
    
    finalColor *= magBrightness * hdrMultiplier;
    
    gl_FragColor = vec4(finalColor, brightness * magBrightness);
  }
`;

// ═══════════════════════════════════════════════════════════════
// ATMOSPHERE SHADERS — Rayleigh + Mie scattering
// ═══════════════════════════════════════════════════════════════

export const atmosphereVertexShader = /* glsl */ `
  varying vec3 vWorldPosition;
  varying vec3 vSunDirection;
  
  uniform vec3 uSunDirection;
  
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vSunDirection = uSunDirection;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const atmosphereFragmentShader = /* glsl */ `
  varying vec3 vWorldPosition;
  varying vec3 vSunDirection;
  
  uniform float uSunIntensity;
  uniform float uAtmosphereHeight;
  uniform vec3 uGroundColor;
  
  // Rayleigh scattering coefficients (wavelength-dependent)
  const vec3 betaR = vec3(5.5e-6, 13.0e-6, 22.4e-6);
  // Mie scattering coefficient
  const float betaM = 21e-6;
  // Mie preferred scattering direction
  const float mieG = 0.76;
  
  // Scale height
  const float HR = 7994.0;  // Rayleigh scale height (m)
  const float HM = 1200.0;  // Mie scale height (m)
  
  const float PI = 3.14159265359;
  
  // Rayleigh phase function
  float rayleighPhase(float cosTheta) {
    return 3.0 / (16.0 * PI) * (1.0 + cosTheta * cosTheta);
  }
  
  // Mie phase function (Henyey-Greenstein)
  float miePhase(float cosTheta, float g) {
    float g2 = g * g;
    return 3.0 / (8.0 * PI) * ((1.0 - g2) * (1.0 + cosTheta * cosTheta))
         / (pow(1.0 + g2 - 2.0 * g * cosTheta, 1.5) * (2.0 + g2));
  }
  
  void main() {
    vec3 direction = normalize(vWorldPosition);
    float sunCosAngle = dot(direction, normalize(vSunDirection));
    
    // Altitude above horizon: direction.y maps to [-1, 1]
    float altitude = direction.y;
    
    // Optical depth approximation
    float opticalDepthR = exp(-max(altitude, 0.0) * 8.0) * HR;
    float opticalDepthM = exp(-max(altitude, 0.0) * 3.0) * HM;
    
    // Scattering
    vec3 rayleigh = betaR * rayleighPhase(sunCosAngle) * opticalDepthR;
    float mie = betaM * miePhase(sunCosAngle, mieG) * opticalDepthM;
    
    // Extinction
    vec3 extinction = exp(-(betaR * opticalDepthR + betaM * opticalDepthM));
    
    // Combine scattering
    vec3 inscattering = (rayleigh + mie) * uSunIntensity * (1.0 - extinction);
    
    // Night sky base color (deep blue-black)
    vec3 nightSky = vec3(0.002, 0.004, 0.012);
    
    // Transition: night ↔ day based on sun altitude
    float sunAlt = vSunDirection.y;
    float dayFactor = smoothstep(-0.15, 0.15, sunAlt);
    
    // Twilight colors
    vec3 twilightColor = vec3(0.0);
    if (sunAlt > -0.18 && sunAlt < 0.05) {
      float twilightFactor = smoothstep(-0.18, -0.05, sunAlt) * smoothstep(0.05, -0.05, sunAlt);
      // Warm horizon during twilight
      float horizonFactor = exp(-abs(altitude) * 4.0);
      twilightColor = mix(
        vec3(0.06, 0.02, 0.08),  // purple twilight
        vec3(0.8, 0.3, 0.05),    // orange horizon
        horizonFactor
      ) * twilightFactor;
    }
    
    vec3 skyColor = mix(nightSky, inscattering + twilightColor, dayFactor);
    
    // Horizon extinction (objects near horizon are dimmer/redder)
    float horizonMask = smoothstep(-0.05, 0.1, altitude);
    vec3 horizonColor = mix(uGroundColor, skyColor, horizonMask);
    
    // Tone mapping will be done in post-processing
    gl_FragColor = vec4(horizonColor, 1.0 - horizonMask * 0.3);
  }
`;

// ═══════════════════════════════════════════════════════════════
// MILKY WAY SHADERS — Equirectangular sphere
// ═══════════════════════════════════════════════════════════════

export const milkyWayVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const milkyWayFragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  
  uniform sampler2D uTexture;
  uniform float uBrightness;
  uniform float uContrast;
  
  void main() {
    vec4 texColor = texture2D(uTexture, vUv);
    
    // Apply contrast and brightness
    vec3 color = texColor.rgb;
    color = (color - 0.5) * uContrast + 0.5;
    color *= uBrightness;
    
    // Slight blue tint for realism
    color *= vec3(0.85, 0.9, 1.0);
    
    gl_FragColor = vec4(max(color, vec3(0.0)), texColor.a);
  }
`;

// ═══════════════════════════════════════════════════════════════
// PROCEDURAL MILKY WAY (fallback when no texture)
// ═══════════════════════════════════════════════════════════════

export const proceduralMilkyWayFragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  
  uniform float uTime;
  
  // Simplex noise approximation
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }
  
  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                       -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m; m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }
  
  // FBM (fractal brownian motion)
  float fbm(vec2 p) {
    float f = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 6; i++) {
      f += amp * snoise(p);
      p *= 2.0;
      amp *= 0.5;
    }
    return f;
  }
  
  void main() {
    // Map UV to galactic coordinates
    // The Milky Way band runs roughly along the equator in galactic coords
    vec2 uv = vUv;
    
    // Galactic latitude: distance from equator
    float galLat = abs(uv.y - 0.5) * 2.0; // 0 at equator, 1 at poles
    
    // Main Milky Way band
    float band = exp(-galLat * galLat * 12.0);
    
    // Add structure with noise
    float noise1 = fbm(uv * vec2(4.0, 8.0));
    float noise2 = fbm(uv * vec2(8.0, 16.0) + 5.0);
    float noise3 = fbm(uv * vec2(16.0, 32.0) + 10.0);
    
    // Dust lanes (dark patches)
    float dust = smoothstep(0.1, 0.5, noise1) * band * 0.6;
    
    // Star clouds (bright patches)
    float clouds = max(0.0, noise2 * 0.3 + noise3 * 0.1) * band;
    
    // Galactic center brightening (around RA ~17h, in galactic coords near center)
    float gcDist = length(vec2(uv.x - 0.72, (uv.y - 0.5) * 2.0));
    float gcBright = exp(-gcDist * gcDist * 3.0) * 0.4;
    
    // Combined
    float brightness = (band * 0.3 + clouds * 0.5 + gcBright) * (1.0 - dust * 0.7);
    brightness = max(0.0, brightness);
    
    // Color: slightly warm near center, blue in outer regions
    vec3 warmColor = vec3(0.15, 0.12, 0.08);
    vec3 coolColor = vec3(0.06, 0.08, 0.12);
    vec3 mwColor = mix(coolColor, warmColor, gcBright / max(brightness, 0.01));
    
    // Scattered unresolved stars
    float scatter = fbm(uv * vec2(64.0, 128.0)) * 0.05 * band;
    
    vec3 color = mwColor * brightness + vec3(scatter);
    
    gl_FragColor = vec4(color, 1.0);
  }
`;

// ═══════════════════════════════════════════════════════════════
// PLANET SHADER — Disc with glow
// ═══════════════════════════════════════════════════════════════

export const planetVertexShader = /* glsl */ `
  attribute float aSize;
  varying vec3 vColor;
  varying float vSize;

  uniform float uPixelRatio;
  uniform float uFov;

  void main() {
    vColor = color;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float baseFov = 60.0;
    float zoomFactor = baseFov / max(uFov, 1.0);
    float size = aSize * zoomFactor;
    vSize = size;
    gl_PointSize = max(6.0, size) * uPixelRatio;
  }
`;

export const planetFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vSize;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center) * 2.0;
    if (dist > 1.0) discard;

    // Solid disc with soft edge
    float disc = smoothstep(1.0, 0.7, dist);
    // Outer glow
    float glow = exp(-dist * dist * 1.5) * 0.4;

    float brightness = disc + glow;
    vec3 color = vColor * brightness;

    // HDR for bloom pickup
    color *= 2.0;

    gl_FragColor = vec4(color, brightness);
  }
`;

// ═══════════════════════════════════════════════════════════════
// MOON SHADER — Disc with phase illumination
// ═══════════════════════════════════════════════════════════════

export const moonVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const moonFragmentShader = /* glsl */ `
  varying vec2 vUv;

  uniform float uPhase;        // 0..1 (0 = new, 0.5 = full)
  uniform float uIllumination; // 0..1
  uniform float uPosAngle;     // position angle of bright limb in radians

  void main() {
    vec2 p = (vUv - 0.5) * 2.0; // -1..1
    float r = length(p);
    if (r > 1.0) discard;

    // Surface detail (very simple craters)
    float detail = 1.0
      - 0.08 * smoothstep(0.0, 0.3, length(p - vec2(-0.2, 0.15)))
      - 0.06 * smoothstep(0.0, 0.2, length(p - vec2(0.3, -0.2)))
      - 0.05 * smoothstep(0.0, 0.25, length(p - vec2(-0.1, -0.3)))
      - 0.04 * smoothstep(0.0, 0.15, length(p - vec2(0.15, 0.35)));

    // Maria (dark regions)
    float maria = 0.9
      - 0.15 * smoothstep(0.0, 0.4, length(p - vec2(-0.15, 0.0)))
      - 0.10 * smoothstep(0.0, 0.3, length(p - vec2(0.2, 0.2)));

    // Phase illumination — terminator line
    // Rotate p by position angle
    float cosPA = cos(uPosAngle);
    float sinPA = sin(uPosAngle);
    vec2 rp = vec2(p.x * cosPA - p.y * sinPA, p.x * sinPA + p.y * cosPA);

    // Phase determines how much of the disc is lit
    float elongation = uPhase * 6.28318; // 0..2*PI
    float termX = cos(elongation); // x-position of terminator

    float lit;
    if (uPhase < 0.5) {
      // Waxing: right side lit (in our coords)
      lit = smoothstep(-0.02, 0.02, rp.x - termX * sqrt(1.0 - rp.y * rp.y));
    } else {
      // Waning: left side lit
      lit = smoothstep(-0.02, 0.02, -rp.x + termX * sqrt(1.0 - rp.y * rp.y));
    }

    // Limb darkening
    float limb = 1.0 - 0.3 * r * r;

    // Base moon color (warm grey)
    vec3 moonColor = vec3(0.85, 0.83, 0.78) * detail * maria;

    // Night side has a very faint earthshine
    vec3 nightSide = vec3(0.02, 0.025, 0.035);

    vec3 finalColor = mix(nightSide, moonColor * limb, lit);

    // Soft edge
    float edge = smoothstep(1.0, 0.95, r);

    // Corona glow
    float corona = exp(-pow(r - 1.0, 2.0) * 20.0) * 0.15 * uIllumination;
    finalColor += vec3(0.9, 0.85, 0.7) * corona;

    gl_FragColor = vec4(finalColor * 3.0, edge); // HDR for bloom
  }
`;

// ═══════════════════════════════════════════════════════════════
// GRID SHADER — Equatorial / Alt-Az coordinate grid
// ═══════════════════════════════════════════════════════════════

export const gridVertexShader = /* glsl */ `
  varying float vAlpha;
  attribute float aAlpha;
  void main() {
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const gridFragmentShader = /* glsl */ `
  varying float vAlpha;
  uniform vec3 uColor;
  void main() {
    gl_FragColor = vec4(uColor, vAlpha * 0.25);
  }
`;

// ═══════════════════════════════════════════════════════════════
// DEEP SPACE BACKGROUND — Cinematic gradient + nebula + grain
// ═══════════════════════════════════════════════════════════════

export const deepSpaceVertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const deepSpaceFragmentShader = /* glsl */ `
  varying vec3 vDirection;
  uniform float uTime;
  
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  
  float fbm(vec2 p) {
    float f = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      f += amp * noise(p);
      p *= 2.0;
      amp *= 0.5;
    }
    return f;
  }
  
  void main() {
    vec3 dir = normalize(vDirection);
    
    // Spherical coordinates
    float phi = atan(dir.z, dir.x);
    float theta = asin(clamp(dir.y, -1.0, 1.0));
    float t = theta / 3.14159 + 0.5;
    
    // ── Deep space gradient: black → deep navy → subtle purple ──
    vec3 deepBlack  = vec3(0.0, 0.001, 0.004);
    vec3 deepNavy   = vec3(0.008, 0.014, 0.038);
    vec3 darkPurple = vec3(0.016, 0.008, 0.032);
    
    float azVar = sin(phi * 0.5) * 0.5 + 0.5;
    vec3 baseColor = mix(deepBlack, deepNavy, smoothstep(0.15, 0.55, t));
    baseColor = mix(baseColor, darkPurple, smoothstep(0.55, 0.9, t) * azVar);
    baseColor = mix(baseColor, darkPurple * 0.5, smoothstep(0.35, 0.1, t) * (1.0 - azVar));
    
    // ── Faint nebula clouds (very subtle) ──
    vec2 nebulaUV = vec2(phi / 6.283 + 0.5, t);
    float neb1 = fbm(nebulaUV * 3.0 + uTime * 0.002);
    float neb2 = fbm(nebulaUV * 5.0 + vec2(7.0, 3.0) + uTime * 0.001);
    
    vec3 nebColor1 = vec3(0.025, 0.008, 0.04) * smoothstep(0.35, 0.7, neb1) * 0.35;
    vec3 nebColor2 = vec3(0.008, 0.015, 0.035) * smoothstep(0.4, 0.75, neb2) * 0.25;
    baseColor += nebColor1 + nebColor2;
    
    // ── Subtle film grain ──
    float grain = (hash(gl_FragCoord.xy + fract(uTime * 0.1)) - 0.5) * 0.006;
    baseColor += grain;
    
    gl_FragColor = vec4(max(baseColor, 0.0), 1.0);
  }
`;

// ═══════════════════════════════════════════════════════════════
// DSO (Deep Sky Object) SHADERS — Fuzzy glow sprites
// ═══════════════════════════════════════════════════════════════

export const dsoVertexShader = /* glsl */ `
  attribute float aSize;
  varying vec3 vColor;
  uniform float uFov;
  uniform float uPixelRatio;
  
  void main() {
    vColor = color;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float fovScale = 60.0 / max(uFov, 1.0);
    gl_PointSize = aSize * fovScale * uPixelRatio;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const dsoFragmentShader = /* glsl */ `
  varying vec3 vColor;
  
  void main() {
    vec2 center = gl_PointCoord - 0.5;
    float dist = length(center);
    
    // Soft fuzzy glow (Gaussian-like falloff)
    float glow = exp(-dist * dist * 8.0);
    // Outer halo
    float halo = exp(-dist * dist * 3.0) * 0.3;
    float alpha = glow + halo;
    
    if (alpha < 0.01) discard;
    
    vec3 color = vColor * (glow + halo * 0.5);
    gl_FragColor = vec4(color, alpha);
  }
`;

// ═══════════════════════════════════════════════════════════════
// HORIZON / GROUND PLANE SHADERS — Gradient with compass markers
// ═══════════════════════════════════════════════════════════════

export const horizonVertexShader = /* glsl */ `
  varying vec3 vWorldPosition;
  
  void main() {
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const horizonFragmentShader = /* glsl */ `
  varying vec3 vWorldPosition;
  uniform vec3 uHorizonColor;
  uniform vec3 uGroundColor;
  
  void main() {
    vec3 dir = normalize(vWorldPosition);
    float alt = asin(clamp(dir.y, -1.0, 1.0));
    
    // Fade: visible only below horizon (alt < 0) with smooth transition
    float belowHorizon = smoothstep(0.02, -0.02, alt);
    
    // Ground gradient: darkest at nadir, brighter near horizon
    float t = clamp((-alt) / 1.5708, 0.0, 1.0); // 0 at horizon, 1 at nadir
    vec3 color = mix(uHorizonColor, uGroundColor, t * t);
    
    // Horizon glow line
    float horizonGlow = exp(-abs(alt) * 80.0) * 0.4;
    color += uHorizonColor * horizonGlow;
    
    gl_FragColor = vec4(color, belowHorizon * 0.85);
  }
`;

