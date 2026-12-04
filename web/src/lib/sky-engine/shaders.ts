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
    
    // Magnitude-based size with FOV zoom — capped so stars stay points when zoomed in
    float baseFov = 60.0;
    float zoomFactor = min(baseFov / max(uFov, 1.0), 2.8);

    // Logarithmic flux → visual size
    float flux = pow(10.0, -0.4 * (aMagnitude + 1.5));
    float rawSize = sqrt(flux) * 40.0 * zoomFactor;
    float size = max(1.5, min(rawSize, 16.0));  // hard cap: stars never exceed 16px
    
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

    // ── Airy disc + multi-layer cinematic glow ──

    // Tight Airy-like core (PSF)
    float core = exp(-dist * dist * 28.0);

    // Inner halo: rich colored glow
    float innerHalo = exp(-dist * dist * 6.0) * 0.4;

    // Outer corona: extended bloom feeder
    float corona = exp(-dist * dist * 1.2) * 0.08;

    // ── Atmospheric scintillation ──
    float t = uTime;
    float flicker = 1.0
      - 0.07 * sin(t * 1.7 + vMagnitude * 4.1 + gl_FragCoord.x * 0.013)
      - 0.05 * sin(t * 2.9 + vMagnitude * 7.3 + gl_FragCoord.y * 0.011)
      - 0.03 * sin(t * 0.8 + vMagnitude * 2.0);
    float flickerMix = smoothstep(0.0, 5.0, vMagnitude);
    flicker = mix(1.0, flicker, flickerMix);

    // ── Dramatic diffraction spikes (telescope-quality) ──
    float spikes = 0.0;
    if (vMagnitude < 2.5 && vPointSize > 3.0) {
      float spikeStrength = min(smoothstep(2.5, -1.5, vMagnitude), 1.0) * 0.55;
      float angle = atan(center.y, center.x);
      // 6-point star pattern (like Schmidt-Cassegrain spider vanes)
      float spike6 = pow(abs(cos(angle * 3.0)), 80.0);
      // Secondary 6-point rotated 30deg
      float spike6b = pow(abs(cos(angle * 3.0 + 0.524)), 140.0) * 0.3;
      float breathe = 0.88 + 0.12 * sin(uTime * 0.7 + vMagnitude * 3.0);
      float radialFade = pow(max(1.0 - dist, 0.0), 1.2);
      spikes = (spike6 + spike6b) * spikeStrength * breathe * radialFade;
    }

    float brightness = (core + innerHalo + corona + spikes) * flicker;

    // ── Color: white-hot core → B-V colored halo → blue corona ──
    vec3 hotWhite = vec3(1.0, 0.99, 0.97);
    vec3 coreColor = mix(hotWhite, vColor, 0.1);
    vec3 haloColor = vColor * 1.1;
    vec3 coronaColor = mix(vColor, vec3(0.65, 0.72, 1.0), 0.2);

    vec3 finalColor = coreColor * core
                    + haloColor * innerHalo
                    + coronaColor * corona
                    + mix(hotWhite, vColor, 0.3) * spikes * 0.5;

    // Magnitude-based overall brightness
    float magBrightness = smoothstep(uLimitMag, -1.5, vMagnitude);

    // HDR: strong boost for bright stars — feeds bloom for cinematic glow
    float brightFactor = smoothstep(3.5, -1.5, vMagnitude);
    float hdrMultiplier = 1.0 + brightFactor * 1.4;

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
  uniform float uBias;
  
  void main() {
    // Mip bias: keeps the band, clouds and dust lanes but melts the photo's
    // own pin-point stars (our real catalogue stars are drawn on top).
    vec4 texColor = texture2D(uTexture, vUv, uBias);

    // The panorama is a very dark linear photo: grade it in perceptual space.
    vec3 p = pow(max(texColor.rgb, 0.0), vec3(1.0 / 2.2));
    p = max(p - 0.03, 0.0) * uBrightness;          // black point + gain
    vec3 color = pow(min(p, vec3(1.0)), vec3(uContrast)); // back to linear-ish

    // True-colour saturation: warm golden core, cool blue arms
    float l = dot(color, vec3(0.2126, 0.7152, 0.0722));
    // faint → neutral (no chroma noise); bright clouds keep vivid true colour
    float sat = mix(0.4, 1.3, smoothstep(0.03, 0.18, l));
    color = mix(vec3(l), color, sat) * vec3(0.95, 0.97, 1.06);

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

// Old point-sprite shaders kept as fallback exports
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
    gl_PointSize = max(8.0, size) * uPixelRatio;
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
    float disc = smoothstep(1.0, 0.85, dist);
    // Limb darkening effect (like a real planet)
    float limb = 1.0 - 0.35 * pow(dist, 2.0);

    float brightness = disc * limb;
    vec3 color = vColor * brightness;

    // Slight shading gradient for 3D appearance
    vec3 shading = mix(vColor * 0.7, vColor * 1.1, 0.5 - center.x * 0.5);
    color = mix(color, shading * brightness, disc * 0.5);

    gl_FragColor = vec4(color, brightness);
  }
`;

// ═══════════════════════════════════════════════════════════════
// PLANET SPHERE SHADER — Procedural 3D planet surfaces
// ═══════════════════════════════════════════════════════════════

export const planetSphereVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Procedural planet fragment shader.
 * uPlanetType: 0=Mercury, 1=Venus, 2=Mars, 3=Jupiter, 4=Saturn, 5=Uranus, 6=Neptune
 * uBaseColor: planet's base color
 * uSunDir: direction to the sun in view space
 * uPhase: illuminated fraction 0-1
 */
export const planetSphereFragmentShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;

  uniform vec3 uBaseColor;
  uniform vec3 uSecondColor;
  uniform int uPlanetType;
  uniform vec3 uSunDir;
  uniform float uTime;

  // Simple hash noise
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      val += amp * noise(p);
      p *= 2.0;
      amp *= 0.5;
    }
    return val;
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uSunDir);

    // Diffuse lighting
    float NdotL = dot(N, L);
    float diffuse = max(0.0, NdotL);

    // Soft terminator (atmospheric scattering effect)
    float terminator = smoothstep(-0.1, 0.2, NdotL);

    // Spherical UV for noise sampling
    float theta = atan(N.z, N.x);
    float phi = acos(N.y);
    vec2 sphUv = vec2(theta / 6.28318 + 0.5, phi / 3.14159);

    vec3 surfaceColor;

    // Mercury: grey, cratered
    if (uPlanetType == 0) {
      float craters = fbm(sphUv * 30.0) * 0.4;
      float largeCraters = (1.0 - smoothstep(0.0, 0.15, length(sphUv - vec2(0.3, 0.4)))) * 0.15;
      surfaceColor = uBaseColor * (0.7 + craters - largeCraters);
    }
    // Venus: cloudy yellowish
    else if (uPlanetType == 1) {
      float clouds = fbm(sphUv * 8.0 + uTime * 0.01);
      float bands = fbm(vec2(sphUv.x * 3.0, sphUv.y * 12.0) + uTime * 0.005);
      surfaceColor = mix(uBaseColor, uSecondColor, clouds * 0.5 + bands * 0.2);
    }
    // Mars: rusty with dark regions and polar caps
    else if (uPlanetType == 2) {
      float terrain = fbm(sphUv * 20.0);
      float darkRegions = smoothstep(0.4, 0.6, fbm(sphUv * 6.0));
      float polarCap = smoothstep(0.12, 0.05, sphUv.y) + smoothstep(0.88, 0.95, sphUv.y);
      surfaceColor = mix(uBaseColor, uBaseColor * 0.5, darkRegions * 0.4);
      surfaceColor = mix(surfaceColor, vec3(0.95, 0.93, 0.9), polarCap * 0.7);
      surfaceColor *= (0.8 + terrain * 0.3);
    }
    // Jupiter: horizontal bands with Great Red Spot
    else if (uPlanetType == 3) {
      float lat = sphUv.y;
      float bands = sin(lat * 40.0) * 0.5 + 0.5;
      float turbulence = fbm(vec2(sphUv.x * 15.0 + uTime * 0.008, lat * 20.0)) * 0.3;
      vec3 bandColor = mix(uBaseColor, uSecondColor, bands);
      bandColor = mix(bandColor, bandColor * (0.7 + turbulence), 0.6);
      // Great Red Spot
      float grs = 1.0 - smoothstep(0.0, 0.08, length(sphUv - vec2(0.65, 0.58)));
      bandColor = mix(bandColor, vec3(0.8, 0.35, 0.2), grs * 0.7);
      surfaceColor = bandColor;
    }
    // Saturn: bands + subtle warm tones
    else if (uPlanetType == 4) {
      float lat = sphUv.y;
      float bands = sin(lat * 30.0) * 0.5 + 0.5;
      float turb = fbm(vec2(sphUv.x * 10.0 + uTime * 0.006, lat * 15.0)) * 0.2;
      surfaceColor = mix(uBaseColor, uSecondColor, bands * 0.5 + turb);
    }
    // Uranus: uniform blue-green with subtle haze
    else if (uPlanetType == 5) {
      float haze = fbm(sphUv * 6.0 + uTime * 0.003) * 0.15;
      surfaceColor = uBaseColor * (0.85 + haze);
    }
    // Neptune: deep blue with storms
    else {
      float storms = fbm(sphUv * 12.0 + uTime * 0.01) * 0.3;
      float darkSpot = 1.0 - smoothstep(0.0, 0.1, length(sphUv - vec2(0.4, 0.55)));
      surfaceColor = mix(uBaseColor, uSecondColor, storms);
      surfaceColor = mix(surfaceColor, uBaseColor * 0.4, darkSpot * 0.5);
    }

    // Apply lighting
    vec3 lit = surfaceColor * terminator;

    // Limb darkening
    float edgeDarken = pow(max(0.0, dot(N, normalize(-vPosition))), 0.4);
    lit *= edgeDarken;

    // Ambient on dark side (faint)
    vec3 ambient = surfaceColor * 0.04;
    vec3 final = mix(ambient, lit, terminator);

    // Keep output below bloom threshold (0.18) to prevent glow
    float maxC = max(final.r, max(final.g, final.b));
    if (maxC > 0.18) final *= 0.18 / maxC;

    gl_FragColor = vec4(final, 1.0);
  }
`;

// ═══════════════════════════════════════════════════════════════
// SATURN RING SHADER
// ═══════════════════════════════════════════════════════════════

export const saturnRingVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const saturnRingFragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  uniform vec3 uSunDir;

  float hash(float p) {
    return fract(sin(p * 127.1) * 43758.5453);
  }

  void main() {
    vec2 center = vUv - 0.5;
    float dist = length(center) * 2.0;

    // Ring spans from 0.5 to 1.0 in UV space (inner to outer edge)
    float innerEdge = 0.52;
    float outerEdge = 0.98;
    if (dist < innerEdge || dist > outerEdge) discard;

    // Radial bands (Cassini division, etc.)
    float r = (dist - innerEdge) / (outerEdge - innerEdge);
    float bands = 0.6 + 0.4 * smoothstep(0.0, 0.02, abs(r - 0.38)); // Cassini division
    bands *= 0.7 + 0.3 * (sin(r * 80.0) * 0.5 + 0.5); // Fine structure
    bands *= 0.8 + 0.2 * hash(floor(r * 40.0)); // Random variation

    // Color: warm beige, fading to translucent at edges
    vec3 ringColor = mix(vec3(0.85, 0.78, 0.65), vec3(0.6, 0.55, 0.48), r);

    // Lighting
    vec3 N = normalize(vNormal);
    float NdotL = abs(dot(N, normalize(uSunDir))); // abs because ring is lit from both sides
    float light = 0.3 + 0.7 * NdotL;

    // Opacity: dense in middle, thin at edges
    float opacity = bands * smoothstep(innerEdge, innerEdge + 0.05, dist) *
                    smoothstep(outerEdge, outerEdge - 0.05, dist) * 0.8;

    // Keep below bloom threshold
    vec3 ringFinal = ringColor * light;
    float ringMax = max(ringFinal.r, max(ringFinal.g, ringFinal.b));
    if (ringMax > 0.18) ringFinal *= 0.18 / ringMax;

    gl_FragColor = vec4(ringFinal, opacity);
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
// DEEP SPACE BACKGROUND — Galaxy texture or cinematic gradient fallback
// ═══════════════════════════════════════════════════════════════

export const deepSpaceVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const deepSpaceFragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform sampler2D uGalaxyTex;
  uniform float uHasTexture;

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
    // ── Deep space with volumetric nebula color ──
    vec3 navy = vec3(0.005, 0.008, 0.020) * (0.85 + 0.35 * vUv.y);

    // Procedural nebula regions — subtle colored gas clouds
    float n1 = fbm(vUv * 3.0 + vec2(0.3, 0.7));
    float n2 = fbm(vUv * 5.0 + vec2(1.4, 2.1));
    float n3 = fbm(vUv * 7.0 + vec2(3.1, 0.5));

    // Deep blue nebula wisps
    vec3 nebula1 = vec3(0.015, 0.025, 0.06) * smoothstep(0.35, 0.7, n1) * 0.6;
    // Faint magenta / emission nebula tint
    vec3 nebula2 = vec3(0.04, 0.008, 0.03) * smoothstep(0.45, 0.75, n2) * 0.4;
    // Teal reflection nebula
    vec3 nebula3 = vec3(0.008, 0.025, 0.035) * smoothstep(0.5, 0.8, n3) * 0.35;

    vec3 color = navy + nebula1 + nebula2 + nebula3;

    if (uHasTexture > 0.5) {
      vec3 texColor = texture2D(uGalaxyTex, vUv).rgb;
      float l = dot(texColor, vec3(0.2126, 0.7152, 0.0722));
      color += vec3(l) * 0.012;
    }

    // Film grain
    float grain = (hash(gl_FragCoord.xy + fract(uTime * 0.1)) - 0.5) * 0.004;
    color += grain;

    gl_FragColor = vec4(max(color, 0.0), 1.0);
  }
`;

// ═══════════════════════════════════════════════════════════════
// COSMIC DUST PARTICLES — Floating motes for depth parallax
// ═══════════════════════════════════════════════════════════════

export const dustVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uFov;
  varying float vAlpha;
  varying float vPhase;

  void main() {
    vPhase = aPhase;
    vec3 pos = position;
    // Gentle drift
    float drift = uTime * 0.02;
    pos.x += sin(drift + aPhase * 6.28) * 2.0;
    pos.y += cos(drift * 0.7 + aPhase * 3.14) * 1.5;
    pos.z += sin(drift * 0.5 + aPhase * 4.71) * 2.0;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float fovScale = 60.0 / max(uFov, 1.0);
    float size = aSize * fovScale * uPixelRatio;
    gl_PointSize = max(1.0, min(size, 6.0));

    // Fade based on breathing cycle
    float breathe = 0.5 + 0.5 * sin(uTime * 0.6 + aPhase * 6.28);
    vAlpha = breathe * 0.35;
  }
`;

export const dustFragmentShader = /* glsl */ `
  varying float vAlpha;
  varying float vPhase;
  uniform float uTime;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float glow = exp(-d * d * 4.0);
    // Slight color variation per particle
    vec3 color = mix(
      vec3(0.6, 0.7, 1.0),
      vec3(1.0, 0.9, 0.8),
      vPhase
    ) * 0.15;
    gl_FragColor = vec4(color * glow, glow * vAlpha);
  }
`;

// ═══════════════════════════════════════════════════════════════
// NEBULA BILLBOARD — Procedural volumetric gas cloud sprites
// ═══════════════════════════════════════════════════════════════

export const nebulaVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const nebulaFragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uOpacity;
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
    for (int i = 0; i < 6; i++) {
      f += amp * noise(p);
      p *= 2.0;
      amp *= 0.5;
    }
    return f;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float dist = length(p);
    if (dist > 1.0) discard;

    // Procedural gas cloud structure
    float n = fbm(p * 3.0 + uTime * 0.02);
    float n2 = fbm(p * 5.0 - uTime * 0.015 + 3.0);

    // Soft radial falloff
    float radial = 1.0 - smoothstep(0.0, 1.0, dist);
    radial = radial * radial;

    // Cloud density
    float density = radial * (0.5 + 0.5 * n) * (0.6 + 0.4 * n2);
    density = smoothstep(0.05, 0.6, density);

    // Color variation within the nebula
    vec3 color = uColor;
    color = mix(color, color * vec3(1.2, 0.9, 1.1), n * 0.4);
    color = mix(color, color * vec3(0.8, 1.0, 1.3), n2 * 0.3);

    float alpha = density * uOpacity;
    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

// ═══════════════════════════════════════════════════════════════
// POST-PROCESSING — Vignette + Chromatic Aberration
// ═══════════════════════════════════════════════════════════════

export const vignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uIntensity: { value: 0.4 },
    uSmoothness: { value: 0.5 },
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
    uniform float uIntensity;
    uniform float uSmoothness;
    varying vec2 vUv;

    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      vec2 center = vUv - 0.5;
      float dist = length(center) * 1.414;
      float vignette = 1.0 - smoothstep(1.0 - uSmoothness, 1.0, dist) * uIntensity;

      float caStrength = dist * dist * 0.003;
      vec2 caOffset = center * caStrength;
      float r = texture2D(tDiffuse, vUv + caOffset).r;
      float b = texture2D(tDiffuse, vUv - caOffset).b;
      color.r = mix(color.r, r, 0.5);
      color.b = mix(color.b, b, 0.5);

      gl_FragColor = vec4(color.rgb * vignette, color.a);
    }
  `,
};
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


// ═══════════════════════════════════════════════════════════════
// IMMERSIVE MODE — landscape horizon, true-scale bodies, body glow
// (used only when SkyEngineOptions.immersive is true)
// ═══════════════════════════════════════════════════════════════

/** Shared GLSL noise helpers (value noise, periodic-safe because sampled in 3D) */
const NOISE_GLSL = /* glsl */ `
  float h31(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float vnoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i + vec3(0,0,0)), h31(i + vec3(1,0,0)), f.x),
                   mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x),
                   mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm3(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + vec3(1.7, 9.2, 4.1); a *= 0.5; }
    return v;
  }
`;

/**
 * Landscape horizon: a dark terrain silhouette (procedural ridge, artistic),
 * atmospheric extinction haze near the horizon and twilight driven by the
 * REAL Sun altitude/azimuth. Scene frame: Y = zenith, North = +Z, East = −X.
 */
export const landscapeVertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const landscapeFragmentShader = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uSunDir;      // world (horizontal) frame, unit
  uniform float uSunAlt;     // degrees
  uniform float uOpacity;    // master fade
  ${NOISE_GLSL}

  // Ridge height (radians) as a periodic function of azimuth
  float ridge(vec2 flat2) {
    vec3 p = vec3(flat2 * 2.2, 0.0);
    float big = fbm3(p + vec3(3.1, 0.0, 7.7));
    float detail = fbm3(p * 6.0 + vec3(11.0, 2.0, 5.0));
    float h = 0.004 + 0.042 * pow(big, 2.2) + 0.004 * detail;
    return h;
  }

  void main() {
    vec3 d = normalize(vDir);
    float alt = asin(clamp(d.y, -1.0, 1.0));
    vec2 flat2 = normalize(d.xz + 1e-6);
    float h = ridge(flat2);

    // Sun-driven sky state
    float night = 1.0 - smoothstep(-18.0, -6.0, uSunAlt);       // 1 = astronomical night
    float twilight = smoothstep(-18.0, -2.0, uSunAlt);          // twilight strength
    float day = smoothstep(-2.0, 6.0, uSunAlt);
    vec2 sunFlat = normalize(uSunDir.xz + 1e-6);
    float towardSun = dot(flat2, sunFlat) * 0.5 + 0.5;          // 1 = sun azimuth

    // ── Ground (below the ridge) ──
    float aa = max(fwidth(alt) * 1.5, 1e-5);
    float ground = 1.0 - smoothstep(h - aa, h + aa, alt);
    float depth = clamp(-alt / 1.2, 0.0, 1.0);
    float tex = fbm3(vec3(flat2 * 40.0, alt * 60.0));
    vec3 groundCol = mix(vec3(0.010, 0.013, 0.022), vec3(0.002, 0.003, 0.006), depth);
    groundCol *= 0.8 + 0.4 * tex;
    // faint rim light where the silhouette meets the glowing sky
    float rim = exp(-max(h - alt, 0.0) * 260.0) * (0.25 + 0.75 * twilight * towardSun);
    groundCol += vec3(0.020, 0.028, 0.045) * rim;
    groundCol = mix(groundCol, groundCol * 1.8 + vec3(0.02, 0.03, 0.05), day * 0.6);

    // ── Sky haze above the ridge: extinction + airglow + twilight ──
    float above = max(alt - h, 0.0);
    float haze = exp(-above / 0.055);
    float broad = exp(-above / 0.35);
    vec3 nightHaze = vec3(0.030, 0.050, 0.090);
    vec3 warm = vec3(0.55, 0.26, 0.10);
    vec3 rose = vec3(0.32, 0.16, 0.26);
    vec3 dusk = mix(rose, warm, pow(towardSun, 3.0));
    vec3 hazeCol = mix(nightHaze, dusk, twilight * (0.35 + 0.65 * pow(towardSun, 2.0)));
    float sunAng = acos(clamp(dot(d, uSunDir), -1.0, 1.0));
    float sunGlow = exp(-sunAng / 0.25) * twilight;
    hazeCol += vec3(0.6, 0.32, 0.12) * sunGlow;
    vec3 dayCol = mix(vec3(0.10, 0.20, 0.42), vec3(0.32, 0.45, 0.62), haze);

    float hazeA = haze * mix(0.55, 0.85, twilight) + broad * twilight * 0.35 + sunGlow * 0.5;
    // In daylight the sky is washed (stars dimmed) — UI states that the night sky is simulated
    hazeA = mix(hazeA, 0.72, day);
    hazeCol = mix(hazeCol, dayCol, day);
    hazeA = clamp(hazeA, 0.0, 0.95);

    vec3 col = mix(hazeCol, groundCol, ground);
    float a = mix(hazeA, 1.0, ground) * uOpacity;
    gl_FragColor = vec4(col, a);
  }
`;

/**
 * True-scale planet body. Body-fixed coordinates come from the object-space
 * position (pole = +Y), lighting from the real Sun→planet direction in view space.
 * Surfaces: real equirectangular map when loaded (uHasMap), procedural fallback otherwise.
 */
export const planetBodyVertexShader = /* glsl */ `
  varying vec3 vObj;
  varying vec3 vNormalV;
  varying vec3 vViewPos;
  varying vec2 vUv;
  void main() {
    vObj = normalize(position);
    vUv = uv;
    vNormalV = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

export const planetBodyFragmentShader = /* glsl */ `
  varying vec3 vObj;
  varying vec3 vNormalV;
  varying vec3 vViewPos;
  varying vec2 vUv;
  uniform vec3 uLightView;   // unit, view space, from planet toward the Sun
  uniform int uType;         // 0 Me 1 Ve 2 Ma 3 Ju 4 Sa 5 Ur 6 Ne
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uSeed;
  ${NOISE_GLSL}

  vec3 jupiter(vec3 o, float lat, float lon) {
    float warp = (fbm3(o * vec3(3.0, 14.0, 3.0) + uSeed) - 0.5) * 0.10;
    float l = lat + warp;
    float b = 0.5 + 0.5 * sin(l * 17.0 + 0.8 * sin(l * 6.0));
    vec3 zone = vec3(0.93, 0.87, 0.76);
    vec3 belt = vec3(0.66, 0.46, 0.32);
    vec3 c = mix(belt, zone, smoothstep(0.25, 0.75, b));
    c *= 0.88 + 0.24 * fbm3(o * vec3(6.0, 40.0, 6.0) + uSeed);
    float polar = smoothstep(0.85, 1.2, abs(lat));
    c = mix(c, vec3(0.55, 0.53, 0.52), polar * 0.7);
    // Great Red Spot (~22°S) — position along longitude is illustrative
    vec2 g = vec2((lon - 1.2) * 0.55, (lat + 0.39) * 1.5);
    float grs = 1.0 - smoothstep(0.035, 0.075, length(g));
    c = mix(c, vec3(0.78, 0.42, 0.28), grs * 0.85);
    return c;
  }
  vec3 saturn(vec3 o, float lat) {
    float warp = (fbm3(o * vec3(2.0, 10.0, 2.0) + uSeed) - 0.5) * 0.05;
    float b = 0.5 + 0.5 * sin((lat + warp) * 22.0);
    vec3 c = mix(vec3(0.80, 0.70, 0.52), vec3(0.92, 0.85, 0.68), b);
    c = mix(c, vec3(0.62, 0.62, 0.60), smoothstep(1.0, 1.35, abs(lat)) * 0.6);
    return c;
  }
  vec3 mars(vec3 o, float lat) {
    float dark = smoothstep(0.48, 0.62, fbm3(o * 2.6 + uSeed));
    vec3 c = mix(vec3(0.78, 0.44, 0.26), vec3(0.42, 0.24, 0.16), dark * 0.75);
    c *= 0.85 + 0.3 * fbm3(o * 14.0 + uSeed);
    float cap = smoothstep(1.13, 1.25, abs(lat));
    return mix(c, vec3(0.95, 0.94, 0.92), cap);
  }

  void main() {
    vec3 o = normalize(vObj);
    float lat = asin(clamp(o.y, -1.0, 1.0));
    float lon = atan(o.z, o.x);
    vec3 albedo;
    if (uHasMap > 0.5) {
      albedo = texture2D(uMap, vUv).rgb;
    } else if (uType == 3) albedo = jupiter(o, lat, lon);
    else if (uType == 4) albedo = saturn(o, lat);
    else if (uType == 2) albedo = mars(o, lat);
    else if (uType == 1) albedo = vec3(0.95, 0.90, 0.78) * (0.94 + 0.08 * fbm3(o * vec3(3.0, 9.0, 3.0) + uSeed));
    else if (uType == 0) albedo = vec3(0.60, 0.57, 0.54) * (0.75 + 0.45 * fbm3(o * 9.0 + uSeed));
    else if (uType == 5) albedo = vec3(0.66, 0.86, 0.89) * (0.96 + 0.06 * sin(lat * 10.0));
    else {
      albedo = vec3(0.30, 0.47, 0.90) * (0.92 + 0.12 * sin(lat * 14.0 + fbm3(o * 5.0) * 2.0));
      albedo = mix(albedo, vec3(0.85, 0.9, 1.0), smoothstep(0.62, 0.7, fbm3(o * vec3(2.0, 12.0, 2.0) + uSeed)) * 0.4);
    }

    vec3 N = normalize(vNormalV);
    vec3 V = normalize(-vViewPos);
    vec3 L = normalize(uLightView);
    float nl = dot(N, L);
    float mu = max(dot(N, V), 0.0);
    bool gas = (uType >= 3);
    // Minnaert limb darkening; soft terminator for atmospheres
    float k = gas ? 0.65 : (uType == 1 ? 0.55 : 0.85);
    float lit = pow(max(nl, 0.0), k) * pow(mu, k - 0.5 > 0.0 ? k - 0.5 : 0.0);
    float soft = smoothstep(-0.06, 0.12, nl);
    lit = mix(lit * soft, lit, gas ? 0.0 : 1.0);
    // Exposure: keep the lit disc inside the tone curve so belts/zones stay readable
    vec3 col = albedo * lit * 0.5;
    // thin atmospheric limb (Venus, Mars, giants)
    if (uType != 0) col += albedo * pow(1.0 - mu, 4.0) * max(nl + 0.2, 0.0) * 0.18;
    col += albedo * 0.006;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** Saturn's rings — radii in units of Saturn's equatorial radius (C ring 1.24 → A ring 2.27) */
export const ringBodyVertexShader = /* glsl */ `
  varying float vR;
  varying vec3 vWorld;
  void main() {
    vR = length(position.xy);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const ringBodyFragmentShader = /* glsl */ `
  varying float vR;
  varying vec3 vWorld;
  uniform vec3 uSunWorld;      // unit, world, toward the Sun
  uniform vec3 uCenter;        // planet centre, world
  uniform float uPlanetR;      // planet radius, world units
  uniform vec3 uNormalWorld;   // ring-plane normal, world
  uniform vec3 uCamWorld;
  uniform sampler2D uRingMap;  // radial colour+opacity strip (Solar System Scope)
  uniform float uHasRingMap;
  uniform vec2 uRingTexR;      // radii (in R) covered by the strip, x=0 → x=1
  ${NOISE_GLSL}

  void main() {
    float r = vR;
    float dens = 0.0;
    vec3 base;
    if (uHasRingMap > 0.5) {
      vec4 t = texture2D(uRingMap, vec2((r - uRingTexR.x) / (uRingTexR.y - uRingTexR.x), 0.5));
      dens = t.a;
      base = t.rgb * 1.6;
    } else {
    // Approximate ring structure (C, B, Cassini division, A, Encke gap)
    dens += smoothstep(1.24, 1.26, r) * (1.0 - smoothstep(1.50, 1.53, r)) * 0.22;           // C
    dens += smoothstep(1.52, 1.56, r) * (1.0 - smoothstep(1.93, 1.95, r)) * 0.92;           // B
    dens += smoothstep(2.02, 2.03, r) * (1.0 - smoothstep(2.26, 2.27, r)) * 0.62;           // A
    dens *= 1.0 - (1.0 - smoothstep(2.208, 2.212, r)) * smoothstep(2.200, 2.204, r) * 0.8; // Encke
    dens *= 0.82 + 0.36 * vnoise(vec3(r * 140.0, 0.0, 0.0));
    base = mix(vec3(0.72, 0.66, 0.56), vec3(0.93, 0.87, 0.74), smoothstep(1.5, 1.9, r));
    }
    if (dens < 0.01) discard;
    // Lit vs unlit face
    float sunSide = dot(uNormalWorld, uSunWorld);
    float camSide = dot(uNormalWorld, normalize(uCamWorld - vWorld));
    float sameSide = sunSide * camSide > 0.0 ? 1.0 : 0.35;
    float light = (0.25 + 0.75 * abs(sunSide)) * sameSide;

    // Planet shadow on the rings
    vec3 toC = uCenter - vWorld;
    float t = dot(toC, uSunWorld);
    float dist = length(toC - uSunWorld * t);
    float shadow = (t > 0.0 && dist < uPlanetR) ? 0.06 : 1.0;

    vec3 col = base * light * shadow * 0.5;
    gl_FragColor = vec4(col, dens);
  }
`;

/** Glow sprites for planets and the Moon (visibility at wide field; fades as the true disc grows) */
export const bodyGlowVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = color;
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio;
  }
`;

export const bodyGlowFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float core = exp(-d * d * 22.0);
    float halo = exp(-d * d * 4.5) * 0.35;
    float wide = exp(-d * 3.0) * 0.12;
    float a = (core + halo + wide) * vAlpha;
    vec3 c = mix(vColor, vec3(1.0), core * 0.6) * (1.0 + core * 0.8);
    gl_FragColor = vec4(c, a);
  }
`;
