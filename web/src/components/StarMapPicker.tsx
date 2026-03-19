"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { constellationFullName } from "@/lib/utils";

/* ─────────────────── Types ─────────────────── */
interface StarData {
  id: string; ra: number; dec: number; mag: number;
  spect: string | null; constellation: string | null;
  properName: string | null; dist: number | null;
  isBinary: boolean; hipId: number | null;
  isAvailable?: boolean;
}

interface Props {
  lat: number; lng: number;
  minMag?: number; maxMag?: number;
  constellation?: string; packageType?: string;
  selected: StarData | null;
  onSelect: (star: StarData) => void;
}

/* ─────── Constellation stick-figure lines (RA h, Dec °) ─────── */
type Seg = [[number,number],[number,number]];
const CL: Record<string, Seg[]> = {
  Ori: [[[5.92,7.41],[5.42,6.35]],[[5.92,7.41],[5.68,-1.94]],[[5.42,6.35],[5.53,-0.30]],
       [[5.68,-1.94],[5.60,-1.20]],[[5.60,-1.20],[5.53,-0.30]],[[5.53,-0.30],[5.24,-8.20]],
       [[5.68,-1.94],[5.80,-9.67]],[[5.59,9.93],[5.92,7.41]],[[5.59,9.93],[5.42,6.35]]],
  UMa: [[[11.06,61.75],[11.03,56.38]],[[11.03,56.38],[11.90,53.69]],[[11.90,53.69],[12.26,57.03]],
        [[12.26,57.03],[11.06,61.75]],[[12.26,57.03],[12.90,55.96]],[[12.90,55.96],[13.40,54.93]],
        [[13.40,54.93],[13.79,49.31]]],
  Cas: [[[0.15,59.15],[0.68,56.54]],[[0.68,56.54],[0.95,60.72]],[[0.95,60.72],[1.43,60.24]],
        [[1.43,60.24],[1.91,63.67]]],
  Cyg: [[[20.69,45.28],[20.37,40.26]],[[20.37,40.26],[19.51,27.96]],[[20.37,40.26],[20.77,33.97]],
        [[20.37,40.26],[20.22,46.11]],[[20.69,45.28],[20.22,46.11]]],
  Leo: [[[10.14,11.97],[10.33,19.84]],[[10.33,19.84],[11.24,20.52]],[[11.24,20.52],[11.82,14.57]],
        [[10.14,11.97],[9.76,23.77]],[[9.76,23.77],[9.88,26.01]],[[9.88,26.01],[10.28,23.42]],
        [[10.28,23.42],[10.33,19.84]]],
  Sco: [[[16.49,-26.43],[16.01,-22.62]],[[16.01,-22.62],[15.98,-19.81]],[[16.49,-26.43],[16.84,-34.29]],
        [[16.84,-34.29],[17.56,-37.10]],[[17.56,-37.10],[17.62,-43.00]],[[16.49,-26.43],[16.87,-38.05]]],
  Gem: [[[7.58,31.89],[7.76,28.03]],[[7.58,31.89],[6.75,25.13]],[[7.76,28.03],[6.63,16.40]],
        [[6.75,25.13],[6.38,22.51]],[[6.63,16.40],[6.38,22.51]]],
  Tau: [[[4.60,16.51],[4.33,15.63]],[[4.33,15.63],[3.79,24.11]],[[3.79,24.11],[3.41,19.18]],
        [[4.33,15.63],[4.48,19.18]],[[4.48,19.18],[5.63,21.14]]],
  Lyr: [[[18.62,38.78],[18.75,37.60]],[[18.75,37.60],[18.98,32.69]],[[18.98,32.69],[18.83,33.36]],
        [[18.83,33.36],[18.75,37.60]]],
  Aql: [[[19.85,8.87],[19.77,10.61]],[[19.77,10.61],[19.42,3.11]],[[19.85,8.87],[20.19,0.82]],
        [[19.85,8.87],[19.10,13.86]]],
  CMa: [[[6.75,-16.72],[6.38,-17.96]],[[6.38,-17.96],[7.14,-26.39]],[[7.14,-26.39],[7.40,-29.30]],
        [[6.75,-16.72],[7.03,-15.63]],[[7.03,-15.63],[7.14,-26.39]]],
  UMi: [[[2.53,89.26],[17.04,86.59]],[[17.04,86.59],[15.73,77.79]],[[15.73,77.79],[14.85,74.16]],
        [[14.85,74.16],[16.29,75.76]],[[16.29,75.76],[15.35,71.83]],[[15.35,71.83],[14.85,74.16]]],
  Per: [[[3.41,49.86],[3.08,53.51]],[[3.08,53.51],[3.15,57.07]],[[3.15,57.07],[3.97,40.01]],
        [[3.08,53.51],[3.97,40.01]]],
  Boo: [[[14.26,19.18],[13.91,18.40]],[[14.26,19.18],[14.53,30.37]],[[14.53,30.37],[14.69,38.31]],
        [[14.26,19.18],[14.75,27.07]]],
  Peg: [[[21.74,9.88],[23.08,15.21]],[[23.08,15.21],[23.06,28.08]],[[23.06,28.08],[0.22,15.18]],
        [[0.22,15.18],[23.08,15.21]]],
  And: [[[0.22,15.18],[0.66,29.09]],[[0.66,29.09],[1.16,35.62]],[[1.16,35.62],[0.95,38.50]]],
};

/* ─────────────────── Astronomy ─────────────────── */
function getLST(lng: number, offsetH: number): number {
  const jd = 2440587.5 + Date.now() / 86400000;
  const d = jd - 2451545.0;
  let gmst = 18.697374558 + 24.06570982441908 * d;
  gmst = ((gmst % 24) + 24) % 24;
  return ((gmst + lng / 15 + offsetH) % 24 + 24) % 24;
}

const D2R = Math.PI / 180, R2D = 180 / Math.PI;

function raDecToAltAz(ra: number, dec: number, lat: number, lst: number): { alt: number; az: number } {
  const H = (lst - ra) * 15 * D2R;
  const dR = dec * D2R, lR = lat * D2R;
  const sinA = Math.sin(dR) * Math.sin(lR) + Math.cos(dR) * Math.cos(lR) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinA))) * R2D;
  const cosAz = (Math.sin(dR) - Math.sin(alt * D2R) * Math.sin(lR)) /
    (Math.cos(alt * D2R) * Math.cos(lR) + 1e-10);
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz))) * R2D;
  if (Math.sin(H) > 0) az = 360 - az;
  return { alt, az };
}

/* Gnomonic (rectilinear) projection from alt/az to screen coords */
function gnomonicProject(alt: number, az: number, cAlt: number, cAz: number, fovW: number, W: number, H: number) {
  const a1 = alt * D2R, a0 = cAlt * D2R;
  const dAz = (az - cAz) * D2R;
  const cosC = Math.sin(a0) * Math.sin(a1) + Math.cos(a0) * Math.cos(a1) * Math.cos(dAz);
  if (cosC < 0.01) return null; // behind viewer
  const x = (Math.cos(a1) * Math.sin(dAz)) / cosC;
  const y = (Math.cos(a0) * Math.sin(a1) - Math.sin(a0) * Math.cos(a1) * Math.cos(dAz)) / cosC;
  const scale = W / (2 * Math.tan((fovW / 2) * D2R));
  const sx = W / 2 + x * scale;
  const sy = H / 2 - y * scale;
  if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) return null;
  return { x: sx, y: sy };
}

/* Star rendering helpers */
function spectCol(sp: string | null | undefined): string {
  if (!sp) return "#ffffff";
  const c: Record<string, string> = { O: "#9bb0ff", B: "#aabfff", A: "#cad8ff", F: "#fbf8ff",
    G: "#fff4e8", K: "#ffd2a1", M: "#ffcc6f" };
  return c[sp[0]?.toUpperCase()] ?? "#ffffff";
}

function magR(mag: number, fov: number): number {
  const zoomFactor = 90 / fov;
  return Math.max(0.5, (5.5 - mag * 0.65) * Math.min(zoomFactor, 3));
}

const rng = (s: number) => { let x = Math.sin(s + 1) * 10000; return x - Math.floor(x); };

/* ─────── Ambient Sky Music (Web Audio API) ─────── */
class SkyAmbience {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private running = false;

  start() {
    if (this.running) return;
    this.running = true;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);
    // Fade in
    this.masterGain.gain.linearRampToValueAtTime(0.18, this.ctx.currentTime + 3);

    // Deep space drone — layered oscillators
    const freqs = [55, 82.5, 110, 165, 220];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.value = f < 100 ? 0.12 : f < 150 ? 0.06 : 0.025;
      osc.connect(g);

      // Slow LFO tremolo
      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.05 + (f / 500);
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = g.gain.value * 0.5;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      lfo.start();

      g.connect(this.masterGain!);
      osc.start();
      this.nodes.push(osc, lfo, g, lfoGain);
    }

    // Filtered noise (cosmic wind)
    const bufferSize = this.ctx.sampleRate * 4;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 200;
    bp.Q.value = 0.4;
    const ng = this.ctx.createGain();
    ng.gain.value = 0.04;
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain!);
    noise.start();
    this.nodes.push(noise, bp, ng);

    // Ethereal pad — detuned triangle waves
    for (const f of [261.6, 329.6, 392]) {
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = f;
      // slow detune sweep
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.02;
      const lfoG = this.ctx.createGain();
      lfoG.gain.value = 3;
      lfo.connect(lfoG);
      lfoG.connect(osc.detune);
      lfo.start();

      const g = this.ctx.createGain();
      g.gain.value = 0.012;
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start();
      this.nodes.push(osc, lfo, lfoG, g);
    }
  }

  setVolume(v: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.linearRampToValueAtTime(v * 0.25, this.ctx.currentTime + 0.5);
    }
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.5);
    }
    setTimeout(() => {
      this.ctx?.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.nodes = [];
    }, 2000);
  }

  get isRunning() { return this.running; }
}

/* ─────────── Viewing Modes ─────────── */
type ViewMode = "realistic" | "deep" | "night" | "enhanced";
const VIEW_MODES: { key: ViewMode; label: string; icon: string }[] = [
  { key: "realistic", label: "Realistic", icon: "🌌" },
  { key: "deep",      label: "Deep Sky",  icon: "🔭" },
  { key: "night",     label: "Night Vision", icon: "🔴" },
  { key: "enhanced",  label: "Enhanced",  icon: "✨" },
];

const MODE_COLORS: Record<ViewMode, { bg1: string; bg2: string; horizon: string; grid: string; text: string; star: string; accent: string }> = {
  realistic: { bg1: "#0b1228", bg2: "#030710", horizon: "rgba(30,45,80,0.4)", grid: "rgba(60,110,180,", text: "rgba(140,180,255,", star: "#ffffff", accent: "#fbbf24" },
  deep:      { bg1: "#050818", bg2: "#010208", horizon: "rgba(10,15,40,0.3)", grid: "rgba(40,60,140,",  text: "rgba(100,140,220,", star: "#ffffff", accent: "#60a0ff" },
  night:     { bg1: "#100000", bg2: "#080000", horizon: "rgba(40,0,0,0.3)",   grid: "rgba(120,30,30,",  text: "rgba(200,60,60,",   star: "#ff4040", accent: "#ff6060" },
  enhanced:  { bg1: "#0a0820", bg2: "#020110", horizon: "rgba(20,10,50,0.3)", grid: "rgba(80,60,180,",  text: "rgba(160,140,255,", star: "#ffffff", accent: "#c080ff" },
};

/* ══════════════════════ COMPONENT ══════════════════════ */
export default function StarMapPicker({ lat, lng, minMag = 1, maxMag = 6.5,
  constellation, packageType = "standard", selected, onSelect }: Props) {

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const animRef = useRef(0);
  const starsRef = useRef<StarData[]>([]);
  const hovRef = useRef<StarData | null>(null);
  const ambienceRef = useRef<SkyAmbience | null>(null);

  const [hov, setHov] = useState<StarData | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [tOff, setTOff] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showConst, setShowConst] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("realistic");
  const [musicOn, setMusicOn] = useState(false);
  const [musicVol, setMusicVol] = useState(0.7);
  const [showModes, setShowModes] = useState(false);

  // Camera state (azimuth, altitude, FOV) — refs for performance
  const camRef = useRef({ az: 180, alt: 45, fov: 70 });
  const dragRef = useRef<{ sx: number; sy: number; sAz: number; sAlt: number } | null>(null);

  /* ═══════ Music toggle ═══════ */
  useEffect(() => {
    if (musicOn) {
      if (!ambienceRef.current) ambienceRef.current = new SkyAmbience();
      ambienceRef.current.start();
      ambienceRef.current.setVolume(musicVol);
    } else {
      ambienceRef.current?.stop();
      ambienceRef.current = null;
    }
    return () => { ambienceRef.current?.stop(); };
  }, [musicOn]);

  useEffect(() => {
    ambienceRef.current?.setVolume(musicVol);
  }, [musicVol]);

  /* ═══════ Fullscreen ═══════ */
  const toggleFS = useCallback(() => {
    setFullscreen(v => {
      const next = !v;
      if (next) {
        wrapRef.current?.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const h = () => { if (!document.fullscreenElement) setFullscreen(false); };
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);

  /* ═══════ Fetch stars ═══════ */
  useEffect(() => {
    (async () => {
      setLoading(true); setErr(null);
      try {
        const p = new URLSearchParams({ mode: "sky", lat: String(lat), lng: String(lng),
          minMag: String(minMag), maxMag: String(maxMag), package: packageType,
          ...(constellation ? { constellation } : {}) });
        const r = await fetch(`/api/stars?${p}`);
        const d = await r.json();
        starsRef.current = d.stars ?? [];
      } catch { setErr("Failed to load stars."); }
      finally { setLoading(false); }
    })();
  }, [lat, lng, minMag, maxMag, constellation, packageType]);

  /* ═══════ Mouse / touch drag ═══════ */
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = { sx: e.clientX, sy: e.clientY, sAz: camRef.current.az, sAlt: camRef.current.alt };
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    if (dragRef.current) {
      const rect = cvs.getBoundingClientRect();
      const sensitivity = camRef.current.fov / rect.width;
      const dx = e.clientX - dragRef.current.sx;
      const dy = e.clientY - dragRef.current.sy;
      camRef.current.az = ((dragRef.current.sAz - dx * sensitivity) % 360 + 360) % 360;
      camRef.current.alt = Math.max(-5, Math.min(90, dragRef.current.sAlt + dy * sensitivity));
    } else {
      // Hover hit test
      const rect = cvs.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      const vis = (cvs as HTMLCanvasElement & { _vis?: Array<{ star: StarData; sx: number; sy: number; r: number }> })._vis;
      if (!vis) return;
      const scX = cvs.width / rect.width, scY = cvs.height / rect.height;
      let best: StarData | null = null, bestD = 25;
      for (const { star, sx, sy, r } of vis) {
        const d = Math.hypot((mx * scX) - sx, (my * scY) - sy);
        if (d < Math.max(r + 12, 18) && d < bestD) { best = star; bestD = d; }
      }
      hovRef.current = best;
      setHov(best);
      cvs.style.cursor = dragRef.current ? "grabbing" : best ? "pointer" : "grab";
    }
  }, []);

  const onPointerUp = useCallback(() => { dragRef.current = null; }, []);

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    camRef.current.fov = Math.max(10, Math.min(120, camRef.current.fov + e.deltaY * 0.05));
  }, []);

  const onClick = useCallback((e: React.MouseEvent) => {
    if (hovRef.current) onSelect(hovRef.current);
  }, [onSelect]);

  /* ═══════ DRAW ═══════ */
  const draw = useCallback((phase: number) => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const parent = cvs.parentElement;
    if (!parent) return;

    // Match canvas to container
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = parent.clientWidth, ch = parent.clientHeight;
    const W = Math.round(cw * dpr), H = Math.round(ch * dpr);
    if (cvs.width !== W || cvs.height !== H) { cvs.width = W; cvs.height = H; }

    const ctx = cvs.getContext("2d", { alpha: false });
    if (!ctx) return;

    const cam = camRef.current;
    const mc = MODE_COLORS[viewMode];
    const lst = getLST(lng, tOff);

    /* ═══ BACKGROUND ═══ */
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    // Sky darkens as we look up
    const altFrac = Math.max(0, cam.alt) / 90;
    bg.addColorStop(0, mc.bg2);
    bg.addColorStop(1 - altFrac * 0.5, mc.bg1);
    bg.addColorStop(1, mc.horizon);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* Milky Way band (approximate) */
    if (viewMode !== "night") {
      ctx.save();
      ctx.globalAlpha = viewMode === "deep" ? 0.2 : viewMode === "enhanced" ? 0.15 : 0.08;
      // Project galactic plane — approximate as a band through certain RA/Dec positions
      const mwPoints: Array<{ ra: number; dec: number }> = [];
      for (let raH = 0; raH < 24; raH += 0.5) {
        // Galactic equator approx — sinusoidal wave
        const gDec = 27.4 * Math.sin((raH - 18.5) * 15 * D2R + 0.3) + 5 * Math.sin(raH * 30 * D2R);
        mwPoints.push({ ra: raH, dec: gDec });
      }
      for (const offset of [-12, -6, 0, 6, 12]) {
        for (let i = 0; i < mwPoints.length - 1; i++) {
          const p1Eq = { ra: mwPoints[i].ra, dec: mwPoints[i].dec + offset };
          const p2Eq = { ra: mwPoints[i + 1].ra, dec: mwPoints[i + 1].dec + offset };
          const aa1 = raDecToAltAz(p1Eq.ra, p1Eq.dec, lat, lst);
          const aa2 = raDecToAltAz(p2Eq.ra, p2Eq.dec, lat, lst);
          const s1 = gnomonicProject(aa1.alt, aa1.az, cam.alt, cam.az, cam.fov, W, H);
          const s2 = gnomonicProject(aa2.alt, aa2.az, cam.alt, cam.az, cam.fov, W, H);
          if (!s1 || !s2) continue;
          ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y);
          const intensity = Math.abs(offset) < 8 ? 0.5 : 0.2;
          ctx.strokeStyle = viewMode === "enhanced"
            ? `rgba(120,100,200,${intensity})`
            : `rgba(80,100,160,${intensity})`;
          ctx.lineWidth = Math.abs(offset) < 4 ? 3 : 1.5;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    /* Faint nebula blobs */
    if (viewMode === "deep" || viewMode === "enhanced") {
      const nebulae = [
        { ra: 5.59, dec: -5.4, r: 1.5, name: "Orion Nebula" },
        { ra: 18.3, dec: -13.8, r: 1.2, name: "Eagle Nebula" },
        { ra: 5.64, dec: 22.01, r: 2.0, name: "Crab Nebula" },
        { ra: 12.45, dec: 12.4, r: 1.8, name: "Virgo Cluster" },
      ];
      for (const neb of nebulae) {
        const aa = raDecToAltAz(neb.ra, neb.dec, lat, lst);
        const sp = gnomonicProject(aa.alt, aa.az, cam.alt, cam.az, cam.fov, W, H);
        if (!sp) continue;
        const nebR = (neb.r / cam.fov) * W * 1.2;
        const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, nebR);
        g.addColorStop(0, viewMode === "enhanced" ? "rgba(140,100,200,0.15)" : "rgba(80,100,180,0.12)");
        g.addColorStop(0.5, viewMode === "enhanced" ? "rgba(100,60,160,0.06)" : "rgba(60,80,140,0.05)");
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, nebR, 0, Math.PI * 2); ctx.fill();
      }
    }

    /* ═══ GRID ═══ */
    if (showGrid) {
      ctx.save();
      ctx.setLineDash([4, 10]);
      ctx.lineWidth = 0.7;
      // Altitude circles
      for (const alt of [0, 10, 20, 30, 40, 50, 60, 70, 80]) {
        const pts: Array<{ x: number; y: number }> = [];
        for (let az = 0; az < 360; az += 3) {
          const p = gnomonicProject(alt, az, cam.alt, cam.az, cam.fov, W, H);
          if (p) pts.push(p);
        }
        if (pts.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          if (Math.abs(pts[i].x - pts[i - 1].x) < W * 0.5 && Math.abs(pts[i].y - pts[i - 1].y) < H * 0.5) {
            ctx.lineTo(pts[i].x, pts[i].y);
          } else {
            ctx.moveTo(pts[i].x, pts[i].y);
          }
        }
        ctx.strokeStyle = alt === 0 ? `${mc.grid}0.35)` : alt % 30 === 0 ? `${mc.grid}0.2)` : `${mc.grid}0.08)`;
        ctx.stroke();
        // Label
        if (alt % 30 === 0 || alt === 0) {
          const lp = gnomonicProject(alt, cam.az, cam.alt, cam.az, cam.fov, W, H);
          if (lp) {
            ctx.font = `${10 * dpr}px 'Courier New', monospace`;
            ctx.fillStyle = `${mc.text}0.4)`;
            ctx.textAlign = "left"; ctx.textBaseline = "bottom";
            ctx.fillText(`${alt}°`, lp.x + 4, lp.y - 2);
          }
        }
      }
      // Azimuth lines
      for (let az = 0; az < 360; az += 30) {
        const pts: Array<{ x: number; y: number }> = [];
        for (let alt = -5; alt <= 90; alt += 2) {
          const p = gnomonicProject(alt, az, cam.alt, cam.az, cam.fov, W, H);
          if (p) pts.push(p);
        }
        if (pts.length < 2) continue;
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = az % 90 === 0 ? `${mc.grid}0.18)` : `${mc.grid}0.06)`;
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    /* ═══ COMPASS ═══ */
    const cardinals = [
      { l: "N", az: 0 }, { l: "NE", az: 45 }, { l: "E", az: 90 }, { l: "SE", az: 135 },
      { l: "S", az: 180 }, { l: "SW", az: 225 }, { l: "W", az: 270 }, { l: "NW", az: 315 },
    ];
    for (const cd of cardinals) {
      const p = gnomonicProject(0, cd.az, cam.alt, cam.az, cam.fov, W, H);
      if (!p) continue;
      ctx.font = cd.l.length === 1 ? `bold ${16 * dpr}px sans-serif` : `${11 * dpr}px sans-serif`;
      ctx.fillStyle = cd.l === "N" ? "#4dc8ff" : cd.l === "S" ? "#ff6666" : `${mc.text}0.6)`;
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText(cd.l, p.x, p.y + 4 * dpr);
    }

    /* ═══ CONSTELLATION LINES ═══ */
    if (showConst) {
      ctx.save();
      ctx.lineWidth = 1 * dpr;
      ctx.lineCap = "round";
      for (const [, segs] of Object.entries(CL)) {
        for (const [[r1, d1], [r2, d2]] of segs) {
          const aa1 = raDecToAltAz(r1, d1, lat, lst);
          const aa2 = raDecToAltAz(r2, d2, lat, lst);
          const s1 = gnomonicProject(aa1.alt, aa1.az, cam.alt, cam.az, cam.fov, W, H);
          const s2 = gnomonicProject(aa2.alt, aa2.az, cam.alt, cam.az, cam.fov, W, H);
          if (!s1 || !s2) continue;
          ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y);
          ctx.strokeStyle = viewMode === "night" ? "rgba(120,30,30,0.3)" :
            viewMode === "enhanced" ? "rgba(100,80,200,0.3)" : "rgba(60,120,200,0.25)";
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    /* ═══ STARS ═══ */
    const vis: Array<{ star: StarData; sx: number; sy: number; r: number }> = [];
    const conLabels: Map<string, { x: number; y: number; count: number; minMag: number }> = new Map();

    for (const star of starsRef.current) {
      const aa = raDecToAltAz(star.ra, star.dec, lat, lst);
      if (aa.alt < -2) continue;
      const sp = gnomonicProject(aa.alt, aa.az, cam.alt, cam.az, cam.fov, W, H);
      if (!sp) continue;

      const baseR = magR(star.mag, cam.fov) * dpr;
      const twinkle = 1 + 0.15 * Math.sin(phase * 2.5 + star.ra * 80 + star.dec * 40);
      const rr = baseR * twinkle;
      vis.push({ star, sx: sp.x, sy: sp.y, r: rr });

      const extinction = aa.alt < 12 ? Math.max(0.15, aa.alt / 12) : 1;
      let col = viewMode === "night" ? mc.star : spectCol(star.spect);

      /* Airy glow */
      if (star.mag < 3) {
        const glowR = rr * (star.mag < 1 ? 18 : star.mag < 2 ? 12 : 7);
        const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, glowR);
        if (viewMode === "night") {
          g.addColorStop(0, `rgba(255,60,60,${0.3 * extinction})`);
          g.addColorStop(0.3, `rgba(255,40,40,${0.1 * extinction})`);
        } else {
          g.addColorStop(0, `rgba(200,220,255,${0.3 * extinction})`);
          g.addColorStop(0.3, `rgba(180,200,240,${0.1 * extinction})`);
        }
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, glowR, 0, Math.PI * 2); ctx.fill();
      }

      /* Diffraction spikes */
      if (star.mag < 2) {
        ctx.save();
        ctx.globalAlpha = (0.5 - star.mag * 0.12) * extinction;
        ctx.strokeStyle = col;
        ctx.lineWidth = (star.mag < 0 ? 1.5 : 0.8) * dpr;
        const spikeLen = rr * (star.mag < 0 ? 25 : star.mag < 1 ? 16 : 9);
        for (let a = 0; a < 4; a++) {
          const ang = (a * Math.PI) / 4 + 0.3;
          ctx.beginPath();
          ctx.moveTo(sp.x - Math.cos(ang) * spikeLen, sp.y - Math.sin(ang) * spikeLen);
          ctx.lineTo(sp.x + Math.cos(ang) * spikeLen, sp.y + Math.sin(ang) * spikeLen);
          ctx.stroke();
        }
        ctx.restore();
      }

      /* Star dot */
      ctx.globalAlpha = extinction;
      const sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, rr * 2.4);
      sg.addColorStop(0, col);
      sg.addColorStop(0.35, `${col}88`);
      sg.addColorStop(1, "transparent");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, rr * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sp.x, sp.y, rr, 0, Math.PI * 2);
      ctx.fillStyle = viewMode === "night" ? "#ff4040" : "#ffffff";
      ctx.fill();
      ctx.globalAlpha = 1;

      /* ── Selected star ── */
      if (selected?.id === star.id) {
        const pulse = 1 + 0.2 * Math.sin(phase * 3);
        const ret = rr + 16 * dpr;
        ctx.strokeStyle = mc.accent;
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, ret, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, ret * pulse * 1.3, 0, Math.PI * 2);
        ctx.strokeStyle = `${mc.accent}50`; ctx.stroke();
        // Rotating ticks
        for (let i = 0; i < 4; i++) {
          const ang = (i * Math.PI) / 2 + phase * 0.3;
          ctx.beginPath();
          ctx.moveTo(sp.x + Math.cos(ang) * (ret - 4 * dpr), sp.y + Math.sin(ang) * (ret - 4 * dpr));
          ctx.lineTo(sp.x + Math.cos(ang) * (ret + 8 * dpr), sp.y + Math.sin(ang) * (ret + 8 * dpr));
          ctx.strokeStyle = mc.accent; ctx.lineWidth = 2.5 * dpr; ctx.stroke();
        }
        ctx.font = `bold ${12 * dpr}px sans-serif`;
        ctx.fillStyle = mc.accent;
        ctx.textAlign = "center"; ctx.textBaseline = "top";
        ctx.shadowColor = mc.accent; ctx.shadowBlur = 10;
        ctx.fillText("★ SELECTED", sp.x, sp.y + ret + 6 * dpr);
        ctx.shadowBlur = 0;
      }

      /* Hovered star */
      if (hovRef.current?.id === star.id && selected?.id !== star.id) {
        ctx.beginPath(); ctx.arc(sp.x, sp.y, rr + 10 * dpr, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1 * dpr; ctx.stroke();
        ctx.font = `bold ${12 * dpr}px sans-serif`;
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
        ctx.fillText(star.properName ?? `HIP ${star.hipId ?? "?"}`, sp.x, sp.y - rr - 14 * dpr);
        ctx.font = `${10 * dpr}px sans-serif`;
        ctx.fillStyle = "#90a8cc";
        ctx.fillText(`mag ${star.mag.toFixed(2)} · click to select`, sp.x, sp.y - rr - 3 * dpr);
      }

      /* Star labels */
      if (showLabels && star.properName && star.mag < 2.2 && selected?.id !== star.id && hovRef.current?.id !== star.id) {
        ctx.font = `${10 * dpr}px sans-serif`;
        ctx.fillStyle = `${mc.text}${Math.round(extinction * 0.6 * 255).toString(16).padStart(2, "0")})`;
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText(star.properName, sp.x + rr + 5 * dpr, sp.y);
      }

      /* constellation label accumulator */
      if (star.constellation) {
        const e = conLabels.get(star.constellation);
        if (!e || star.mag < e.minMag) {
          conLabels.set(star.constellation, { x: sp.x, y: sp.y, count: (e?.count ?? 0) + 1, minMag: star.mag });
        }
      }
    }

    /* Constellation labels */
    if (showConst && showLabels) {
      ctx.font = `${11 * dpr}px sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const [abbr, info] of conLabels) {
        if (info.count < 2) continue;
        ctx.fillStyle = viewMode === "night" ? "rgba(180,50,50,0.4)" : "rgba(80,130,200,0.35)";
        ctx.fillText(constellationFullName(abbr).toUpperCase(), info.x, info.y + 20 * dpr);
      }
    }

    /* ═══ HORIZON LINE ═══ */
    {
      const hPts: Array<{ x: number; y: number }> = [];
      for (let az = 0; az < 360; az += 2) {
        const p = gnomonicProject(0, az, cam.alt, cam.az, cam.fov, W, H);
        if (p) hPts.push(p);
      }
      if (hPts.length > 2) {
        ctx.beginPath(); ctx.moveTo(hPts[0].x, hPts[0].y);
        for (let i = 1; i < hPts.length; i++) {
          if (Math.abs(hPts[i].x - hPts[i - 1].x) < W * 0.5) ctx.lineTo(hPts[i].x, hPts[i].y);
          else ctx.moveTo(hPts[i].x, hPts[i].y);
        }
        ctx.strokeStyle = viewMode === "night" ? "rgba(200,30,30,0.5)" : "rgba(80,140,220,0.5)";
        ctx.lineWidth = 1.5 * dpr; ctx.stroke();
      }
    }

    /* ═══ HUD ═══ */
    ctx.save();
    const hudFont = `${11 * dpr}px 'Courier New', monospace`;
    ctx.font = hudFont;
    ctx.fillStyle = `${mc.text}0.5)`;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    const pad = 16 * dpr;
    ctx.fillText(`FOV ${cam.fov.toFixed(0)}°  AZ ${cam.az.toFixed(1)}°  ALT ${cam.alt.toFixed(1)}°`, pad, pad);
    ctx.fillText(`LAT ${lat.toFixed(2)}°  LNG ${lng.toFixed(2)}°  LST ${lst.toFixed(2)}h`, pad, pad + 16 * dpr);
    ctx.fillText(`Stars: ${vis.length}/${starsRef.current.length}  ${viewMode.toUpperCase()} mode`, pad, pad + 32 * dpr);
    if (selected) {
      ctx.fillStyle = `${mc.accent}cc`;
      ctx.fillText(`TARGET: ${selected.properName ?? `HIP ${selected.hipId}`}  RA ${selected.ra.toFixed(3)}h  Dec ${selected.dec.toFixed(2)}°`, pad, pad + 48 * dpr);
    }

    // Corner brackets
    const bk = 35 * dpr;
    ctx.strokeStyle = `${mc.text}0.2)`;
    ctx.lineWidth = 1 * dpr;
    const m = 10 * dpr;
    ctx.beginPath(); ctx.moveTo(m, m + bk); ctx.lineTo(m, m); ctx.lineTo(m + bk, m); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - m, m + bk); ctx.lineTo(W - m, m); ctx.lineTo(W - m - bk, m); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(m, H - m - bk); ctx.lineTo(m, H - m); ctx.lineTo(m + bk, H - m); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - m, H - m - bk); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m - bk, H - m); ctx.stroke();

    // Crosshair center
    const chS = 20 * dpr;
    ctx.strokeStyle = `${mc.text}0.15)`;
    ctx.lineWidth = 0.5 * dpr;
    ctx.beginPath(); ctx.moveTo(W / 2 - chS, H / 2); ctx.lineTo(W / 2 + chS, H / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2, H / 2 - chS); ctx.lineTo(W / 2, H / 2 + chS); ctx.stroke();

    ctx.restore();

    // Shooting stars (every ~10s)
    const shootPhase = (phase * 0.5) % 8;
    if (shootPhase < 0.3) {
      const t = shootPhase / 0.3;
      const sx1 = rng(Math.floor(phase * 0.5 / 8) * 7) * W;
      const sy1 = rng(Math.floor(phase * 0.5 / 8) * 11) * H * 0.6;
      const ang = 0.5 + rng(Math.floor(phase * 0.5 / 8) * 13) * 1;
      const len = 60 * dpr + rng(Math.floor(phase * 0.5 / 8) * 17) * 80 * dpr;
      const headX = sx1 + Math.cos(ang) * len * t;
      const headY = sy1 + Math.sin(ang) * len * t;
      const tailX = headX - Math.cos(ang) * len * 0.4;
      const tailY = headY - Math.sin(ang) * len * 0.4;
      const g = ctx.createLinearGradient(tailX, tailY, headX, headY);
      g.addColorStop(0, "transparent");
      g.addColorStop(0.8, viewMode === "night" ? "rgba(255,80,80,0.4)" : "rgba(200,220,255,0.5)");
      g.addColorStop(1, viewMode === "night" ? "rgba(255,120,120,0.8)" : "rgba(255,255,255,0.8)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(headX, headY); ctx.stroke();
    }

    (cvs as HTMLCanvasElement & { _vis?: typeof vis })._vis = vis;
  }, [lat, lng, selected, tOff, showGrid, showConst, showLabels, viewMode]);

  /* ═══ Animation loop ═══ */
  useEffect(() => {
    let p = 0;
    const loop = () => { p += 0.01; draw(p); animRef.current = requestAnimationFrame(loop); };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  /* ═══ Keyboard shortcuts ═══ */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const spd = 5;
      if (e.key === "ArrowLeft") camRef.current.az = ((camRef.current.az - spd) % 360 + 360) % 360;
      if (e.key === "ArrowRight") camRef.current.az = (camRef.current.az + spd) % 360;
      if (e.key === "ArrowUp") camRef.current.alt = Math.min(90, camRef.current.alt + spd);
      if (e.key === "ArrowDown") camRef.current.alt = Math.max(-5, camRef.current.alt - spd);
      if (e.key === "+" || e.key === "=") camRef.current.fov = Math.max(10, camRef.current.fov - 5);
      if (e.key === "-") camRef.current.fov = Math.min(120, camRef.current.fov + 5);
      if (e.key === "r" || e.key === "R") { camRef.current.az = 180; camRef.current.alt = 45; camRef.current.fov = 70; }
      if (e.key === "f" || e.key === "F") toggleFS();
      if (e.key === "Escape" && fullscreen) toggleFS();
      if (e.key === "m" || e.key === "M") setMusicOn(v => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen, toggleFS]);

  /* ═══════════ RENDER ═══════════ */
  return (
    <div
      ref={wrapRef}
      className={fullscreen
        ? "fixed inset-0 z-[9999] bg-black flex flex-col"
        : "relative w-full rounded-xl overflow-hidden border border-blue-500/20 shadow-[0_0_40px_rgba(59,130,246,0.15)]"
      }
      style={fullscreen ? {} : { height: "70vh", minHeight: 400, maxHeight: 700 }}
    >
      {/* Canvas */}
      <div className="flex-1 relative overflow-hidden" style={{ cursor: "grab" }}>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20 pointer-events-none">
            <div className="text-cyan-400 text-sm flex items-center gap-2 font-mono">
              <span className="animate-spin text-xl">◈</span> LOADING STAR CATALOG…
            </div>
          </div>
        )}
        {err && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20 text-red-400 text-sm">
            {err}
          </div>
        )}
        <canvas
          ref={canvasRef}
          className="block w-full h-full"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={() => { dragRef.current = null; hovRef.current = null; setHov(null); }}
          onClick={onClick}
          onWheel={onWheel}
        />
      </div>

      {/* ─── TOP TOOLBAR ─── */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 bg-black/70 backdrop-blur-md rounded-full px-3 py-1.5 border border-white/10">
        {/* Fullscreen */}
        <button onClick={toggleFS}
          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
            fullscreen ? "bg-red-500/20 border-red-400/40 text-red-300" : "bg-cyan-500/10 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20"
          }`}>
          {fullscreen ? "✕ Exit" : "⛶ Fullscreen"}
        </button>

        <div className="w-px h-4 bg-white/10" />

        {/* Toggle buttons */}
        <button onClick={() => setShowGrid(v => !v)}
          className={`px-2 py-1 rounded-full text-[10px] border transition-all ${showGrid ? "border-blue-400/40 text-blue-300 bg-blue-500/10" : "border-white/10 text-gray-500"}`}>
          Grid
        </button>
        <button onClick={() => setShowConst(v => !v)}
          className={`px-2 py-1 rounded-full text-[10px] border transition-all ${showConst ? "border-indigo-400/40 text-indigo-300 bg-indigo-500/10" : "border-white/10 text-gray-500"}`}>
          Const
        </button>
        <button onClick={() => setShowLabels(v => !v)}
          className={`px-2 py-1 rounded-full text-[10px] border transition-all ${showLabels ? "border-purple-400/40 text-purple-300 bg-purple-500/10" : "border-white/10 text-gray-500"}`}>
          Labels
        </button>

        <div className="w-px h-4 bg-white/10" />

        {/* View mode dropdown */}
        <div className="relative">
          <button onClick={() => setShowModes(v => !v)}
            className="px-2.5 py-1 rounded-full text-[10px] font-bold border border-white/15 text-gray-300 bg-white/5 hover:bg-white/10 transition-all">
            {VIEW_MODES.find(m => m.key === viewMode)?.icon} Mode
          </button>
          {showModes && (
            <div className="absolute top-full mt-1.5 left-0 bg-black/90 backdrop-blur-xl rounded-lg border border-white/15 p-1 min-w-[130px] z-50">
              {VIEW_MODES.map(m => (
                <button key={m.key} onClick={() => { setViewMode(m.key); setShowModes(false); }}
                  className={`w-full text-left px-3 py-1.5 rounded text-[11px] flex items-center gap-2 transition-all ${
                    viewMode === m.key ? "bg-white/10 text-white" : "text-gray-400 hover:bg-white/5 hover:text-white"
                  }`}>
                  <span>{m.icon}</span> {m.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-4 bg-white/10" />

        {/* Music */}
        <button onClick={() => setMusicOn(v => !v)}
          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
            musicOn ? "border-green-400/40 text-green-300 bg-green-500/10" : "border-white/10 text-gray-500 hover:text-gray-300"
          }`}>
          {musicOn ? "♫ On" : "♪ Music"}
        </button>
        {musicOn && (
          <input type="range" min={0} max={1} step={0.05} value={musicVol}
            onChange={(e) => setMusicVol(parseFloat(e.target.value))}
            className="w-14 accent-green-400 h-1" />
        )}
      </div>

      {/* ─── BOTTOM: Time slider + instructions ─── */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1">
        <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md rounded-full px-4 py-1.5 border border-white/10">
          <span className="text-[9px] text-cyan-300/60 font-mono w-14 text-right">
            {tOff >= 0 ? "+" : ""}{tOff.toFixed(1)}h
          </span>
          <input type="range" min={-12} max={12} step={0.5} value={tOff}
            onChange={(e) => setTOff(parseFloat(e.target.value))}
            className="w-40 accent-cyan-400 h-1" />
          <span className="text-[8px] text-gray-500 font-mono">TIME</span>
        </div>
        <p className="text-[8px] text-gray-500/70 font-mono">
          DRAG to look around · SCROLL to zoom · CLICK star to select · Arrow keys to navigate · F fullscreen · M music
        </p>
      </div>

      {/* ─── STAR INFO PANEL ─── */}
      {(hov ?? selected) && (
        <div className={`absolute ${fullscreen ? "bottom-20" : "bottom-16"} left-4 z-30 max-w-xs bg-slate-950/90 border border-cyan-500/20 rounded-xl p-3 backdrop-blur-xl`}>
          {hov && hov.id !== selected?.id ? (
            <div>
              <div className="font-bold text-white text-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />
                {hov.properName ?? `HIP ${hov.hipId ?? hov.id.slice(0, 8)}`}
                <span className="text-[9px] text-gray-400">click to select</span>
              </div>
              <div className="text-gray-400 text-[10px] font-mono mt-1 space-y-0.5">
                <div>RA {hov.ra.toFixed(4)}h · Dec {hov.dec.toFixed(4)}°</div>
                <div>Mag {hov.mag.toFixed(2)} · {hov.constellation ? constellationFullName(hov.constellation) : "—"}</div>
                {hov.dist ? <div>{(hov.dist * 3.26).toFixed(1)} light-years</div> : null}
              </div>
            </div>
          ) : selected ? (
            <div className="flex items-start gap-2.5">
              <div className="text-xl mt-0.5">⭐</div>
              <div>
                <div className="font-bold text-yellow-300 text-sm">
                  {selected.properName ?? `HIP ${selected.hipId ?? selected.id.slice(0, 8)}`}
                  <span className="ml-2 text-[8px] bg-yellow-400/20 text-yellow-400 px-1.5 py-0.5 rounded-full font-mono">LOCKED</span>
                </div>
                <div className="text-gray-400 text-[10px] font-mono mt-1 space-y-0.5">
                  <div>RA {selected.ra.toFixed(4)}h · Dec {selected.dec.toFixed(4)}°</div>
                  <div>Mag {selected.mag.toFixed(2)} · {selected.spect ?? "—"} · {selected.constellation ? constellationFullName(selected.constellation) : "—"}</div>
                  {selected.dist ? <div>{(selected.dist * 3.26).toFixed(1)} ly · {selected.dist.toFixed(1)} pc</div> : null}
                  {selected.isBinary && <div className="text-cyan-300">◈ Binary system</div>}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Footer info */}
      {!fullscreen && (
        <div className="absolute bottom-0 left-0 right-0 text-center py-1 bg-black/40 backdrop-blur text-[9px] text-gray-500 font-mono">
          {starsRef.current.length} stars · HYG v3 catalog · {showConst ? `${Object.keys(CL).length} constellations` : ""} · gnomonic projection
        </div>
      )}
    </div>
  );
}
