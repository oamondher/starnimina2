"use client";
import { useEffect, useRef, useState } from "react";

/*
 * StarField — Stellarium-quality night sky background (optimized)
 *
 * Performance optimizations:
 *  • Canvas sized to VIEWPORT only (not full scrollHeight) — 5-10× less pixels
 *  • Static layers (sky gradient, Milky Way) pre-rendered to offscreen canvas
 *  • Faint stars drawn as simple filled circles, not radial gradients
 *  • Radial gradients only for bright stars (mag < 3)
 *  • Frame-rate capped at ~30fps (~20fps on mobile)
 *  • Pre-computed color strings
 *  • MOBILE: reduced star count, no shooting stars, no moon, 20fps cap
 *  • MOBILE: pauses when tab not visible (Page Visibility API)
 *  • MOBILE: uses will-change: transform for GPU compositing
 */

const SPECT_RGB: Record<string, [number, number, number]> = {
  O: [0.61, 0.69, 1.0], B: [0.67, 0.75, 1.0], A: [0.80, 0.85, 1.0],
  F: [1.0, 0.98, 0.95], G: [1.0, 0.93, 0.74], K: [1.0, 0.76, 0.48],
  M: [1.0, 0.55, 0.35],
};

function spectRGB(sp: string): [number, number, number] {
  if (!sp) return [0.85, 0.87, 1.0];
  return SPECT_RGB[sp[0]?.toUpperCase()] ?? [0.85, 0.87, 1.0];
}

function rng(s: number) { const x = Math.sin(s + 1) * 10000; return x - Math.floor(x); }

type CatStar = [number, number, number, string];

function generateCatalog(): CatStar[] {
  const bright: CatStar[] = [
    [6.752,-16.72,-1.46,"A"],[6.399,-52.70,-0.74,"F"],[14.261,19.18,-0.05,"K"],
    [18.616,38.78,0.03,"A"],[5.278,46.00,0.08,"G"],[5.242,-8.20,0.13,"B"],
    [7.655,5.22,0.34,"F"],[5.920,7.41,0.42,"M"],[1.629,-57.24,0.46,"B"],
    [14.064,-60.37,0.61,"B"],[19.846,8.87,0.77,"A"],[12.443,-63.10,0.77,"B"],
    [4.599,16.51,0.85,"K"],[13.420,-11.16,0.97,"B"],[16.490,-26.43,1.04,"M"],
    [7.755,28.03,1.14,"K"],[22.961,-29.62,1.16,"A"],[20.690,45.28,1.25,"A"],
    [12.795,-59.69,1.25,"B"],[10.140,11.97,1.35,"B"],[6.977,-28.97,1.50,"B"],
    [7.577,31.89,1.58,"A"],[17.560,-37.10,1.63,"B"],[5.419,6.35,1.64,"B"],
    [5.438,28.61,1.65,"B"],[9.220,-69.72,1.68,"A"],[5.604,-1.20,1.69,"B"],
    [22.137,-46.96,1.74,"B"],[5.679,-1.94,1.77,"O"],[8.159,-47.34,1.78,"O"],
    [12.900,55.96,1.77,"A"],[11.062,61.75,1.79,"K"],[3.405,49.86,1.80,"F"],
    [7.140,-26.39,1.84,"F"],[18.403,-34.38,1.85,"B"],[17.622,-42.99,1.87,"F"],
    [8.376,-59.51,1.86,"K"],[13.793,49.31,1.86,"B"],[5.992,44.95,1.90,"A"],
    [16.811,-69.03,1.92,"K"],[6.629,16.40,1.93,"A"],[20.428,-56.74,1.94,"B"],
    [6.379,-17.96,1.98,"B"],[9.460,-8.66,1.98,"K"],[2.530,89.26,2.02,"F"],
    [2.120,23.46,2.00,"K"],[0.727,-17.99,2.02,"K"],[18.921,-26.30,2.02,"B"],
    [13.399,54.93,2.06,"A"],[5.796,-9.67,2.09,"B"],[15.578,26.71,2.23,"A"],
    [17.582,12.56,2.08,"A"],[17.943,51.49,2.23,"K"],[5.534,-0.30,2.23,"O"],
    [0.153,59.15,2.27,"F"],[16.006,-22.62,2.32,"B"],[17.202,-43.24,2.29,"K"],
    [11.031,56.38,2.37,"A"],[23.063,28.08,2.42,"M"],[21.310,62.59,2.51,"A"],
    [21.736,9.88,2.39,"K"],[23.079,15.21,2.49,"B"],[11.818,14.57,2.14,"A"],
    [11.897,53.69,2.44,"A"],[17.173,-15.72,2.43,"A"],[3.136,40.96,2.12,"B"],
    [2.065,42.33,2.17,"K"],[0.044,-45.75,2.39,"K"],[13.926,-42.10,2.17,"A"],
    [9.285,-59.28,2.25,"A"],[9.133,-43.43,2.21,"K"],[8.060,-40.00,2.25,"O"],
    [20.370,40.26,2.23,"F"],[0.675,56.54,2.23,"K"],[1.907,60.24,2.68,"A"],
    [13.912,18.40,2.68,"G"],[17.530,-37.29,2.69,"B"],[0.831,29.09,2.06,"K"],
    [14.848,-16.04,2.75,"B"],[0.438,-42.31,2.39,"K"],[12.263,-17.54,2.59,"B"],
    [14.845,74.16,2.08,"K"],[0.220,15.19,2.83,"B"],[2.971,-40.30,2.88,"A"],
    [15.738,6.43,2.65,"K"],[1.911,20.81,2.64,"A"],[5.661,-34.07,2.64,"B"],
    [20.188,-0.82,2.65,"A"],[12.694,-1.45,2.74,"F"],[7.402,-29.30,2.45,"B"],
    [8.505,60.72,3.35,"G"],
  ];
  const faint: CatStar[] = [];
  for (let i = 0; i < 1200; i++) {
    const theta = i * 2.39996323;
    const u = -1 + 2 * (i + 0.5) / 1200;
    const lat = Math.asin(u) * (180 / Math.PI);
    const lon = (theta * (180 / Math.PI)) % 360;
    const ra = lon / 15, dec = lat;
    const gx = (ra * 15 - 192.85) * Math.PI / 180;
    const galLat = dec - 28.9 * Math.sin(gx);
    const nearGP = Math.exp(-galLat * galLat / 400);
    const mag = 3.0 + rng(i * 7.3) * 2.5 - nearGP * 0.8;
    const specIdx = rng(i * 11.1);
    const sp = specIdx < 0.01 ? "O" : specIdx < 0.06 ? "B" : specIdx < 0.18 ? "A" :
               specIdx < 0.35 ? "F" : specIdx < 0.55 ? "G" : specIdx < 0.78 ? "K" : "M";
    faint.push([ra, dec, Math.max(3.0, Math.min(5.5, mag)), sp]);
  }
  return [...bright, ...faint];
}

const CATALOG = generateCatalog();

const MW_POINTS: [number, number][] = [
  [18.0,-30],[18.5,-25],[19.0,-18],[19.5,-10],[20.0,-5],[20.5,5],
  [21.0,15],[21.5,30],[22.0,45],[22.5,55],[23.0,60],[23.5,58],
  [0.0,55],[0.5,50],[1.0,45],[1.5,42],[2.0,40],[3.0,38],[4.0,35],
  [5.0,30],[5.5,20],[6.0,10],[6.5,0],[7.0,-15],[7.5,-25],[8.0,-35],
  [8.5,-45],[9.0,-50],[10.0,-55],[11.0,-60],[12.0,-63],[13.0,-62],
  [14.0,-58],[15.0,-50],[16.0,-42],[17.0,-35],[17.5,-32],[18.0,-30],
];

/* ═══════════ COMPONENT ═══════════ */
export default function StarField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mobile = window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent);
    setIsMobile(mobile);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let W = 0, H = 0, animId = 0, dpr = 1;

    /* ── Offscreen canvas for static layers ── */
    const bgCanvas = document.createElement("canvas");
    const bgCtx = bgCanvas.getContext("2d");

    /* ── Pre-computed star data ── */
    interface PrepStar {
      ra: number; dec: number; mag: number;
      ri: number; gi: number; bi: number;
      flux: number; baseR: number;
      twinklePhase: number; twinkleSpeed: number;
      colorStr: string;
    }

    const stars: PrepStar[] = CATALOG.map(([ra, dec, mag, sp]) => {
      const [r, g, b] = spectRGB(sp);
      const flux = Math.pow(10, -0.4 * mag);
      const baseR = Math.max(0.4, Math.min(3.5, 0.4 + flux * 0.7));
      const ri = r * 255 | 0, gi = g * 255 | 0, bi = b * 255 | 0;
      return {
        ra, dec, mag, ri, gi, bi, flux, baseR,
        twinklePhase: rng(ra * 100 + dec * 200) * 6.28,
        twinkleSpeed: 0.03 + rng(ra * 100) * 0.04,
        colorStr: `${ri},${gi},${bi}`,
      };
    });

    /* ── Shooting stars ── */
    interface Shooter {
      x: number; y: number; angle: number; speed: number; len: number;
      life: number; maxLife: number; brightness: number;
    }
    const shooters: Shooter[] = [];
    let nextShoot = 150;

    const MOON = { xFrac: 0.84, yAbs: 160, radius: 55,
      craterSeeds: [1.3,4.7,7.1,9.9,13.5,17.2,21.8,25.1,30.3,35.6,40.1,44.4] };

    /* ══ Render static bg to offscreen canvas ══ */
    function renderBackground(siderealOff: number) {
      if (!bgCtx) return;
      bgCanvas.width = W * dpr; bgCanvas.height = H * dpr;
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Sky gradient — deep black space
      const grad = bgCtx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0.00, "#010103"); grad.addColorStop(0.05, "#010103");
      grad.addColorStop(0.15, "#020205"); grad.addColorStop(0.40, "#010103");
      grad.addColorStop(0.70, "#010103"); grad.addColorStop(0.90, "#020204");
      grad.addColorStop(1.00, "#020108");
      bgCtx.fillStyle = grad;
      bgCtx.fillRect(0, 0, W, H);

      // Horizon glow — subtle deep purple
      const hg = bgCtx.createLinearGradient(0, H * 0.85, 0, H);
      hg.addColorStop(0, "transparent"); hg.addColorStop(0.4, "rgba(8,4,15,0.2)");
      hg.addColorStop(0.7, "rgba(10,5,18,0.1)"); hg.addColorStop(1, "rgba(5,3,8,0.15)");
      bgCtx.fillStyle = hg;
      bgCtx.fillRect(0, H * 0.85, W, H * 0.15);

      // Milky Way
      renderMilkyWay(bgCtx, W, H, siderealOff);
    }

    function renderMilkyWay(c: CanvasRenderingContext2D, W: number, H: number, sOff: number) {
      c.save();
      for (let pass = 0; pass < 3; pass++) {
        const bw = [120, 60, 25][pass], al = [0.025, 0.04, 0.06][pass];
        const pts: { x: number; y: number }[] = [];
        for (const [ra, dec] of MW_POINTS) {
          const raRad = ra * (Math.PI / 12) + sOff;
          let sx = ((raRad / (2 * Math.PI)) % 1);
          if (sx < 0) sx += 1;
          sx *= W * 2; if (sx > W * 1.5) sx -= W * 2;
          pts.push({ x: sx, y: (0.5 - dec / 180) * H });
        }
        const topP: { x: number; y: number }[] = [], botP: { x: number; y: number }[] = [];
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i], n = pts[(i + 1) % pts.length];
          const dx = n.x - p.x, dy = n.y - p.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const w = bw * (1.0 + Math.max(0, 1.0 - Math.abs(MW_POINTS[i][0] - 18) / 6) * 0.8);
          topP.push({ x: p.x + nx * w, y: p.y + ny * w });
          botP.push({ x: p.x - nx * w, y: p.y - ny * w });
        }
        c.beginPath(); c.moveTo(topP[0].x, topP[0].y);
        for (let i = 1; i < topP.length; i++) {
          const pr = topP[i - 1], cu = topP[i];
          c.quadraticCurveTo(pr.x, pr.y, (pr.x + cu.x) / 2, (pr.y + cu.y) / 2);
        }
        for (let i = botP.length - 1; i >= 0; i--) {
          const pr = botP[Math.min(i + 1, botP.length - 1)], cu = botP[i];
          c.quadraticCurveTo(pr.x, pr.y, (pr.x + cu.x) / 2, (pr.y + cu.y) / 2);
        }
        c.closePath(); c.fillStyle = `rgba(140,150,200,${al})`; c.fill();

        if (pass === 0) {
          for (let i = 0; i < 150; i++) {
            const idx = Math.floor(rng(i * 5.7) * pts.length), p = pts[idx];
            c.beginPath();
            c.arc(p.x + (rng(i * 3.3) - 0.5) * bw * 2, p.y + (rng(i * 7.1) - 0.5) * bw,
              rng(i * 9.3) * 1.5 + 0.3, 0, Math.PI * 2);
            c.fillStyle = `rgba(160,170,220,${rng(i * 2.1) * 0.06 + 0.01})`; c.fill();
          }
        }
      }
      // Dust lanes
      for (let i = 0; i < 6; i++) {
        const idx = (12 + Math.floor(rng(i * 7.7) * 8)) % MW_POINTS.length;
        const [ra, dec] = MW_POINTS[idx];
        let sx = (((ra * (Math.PI / 12) + sOff) / (2 * Math.PI)) % 1);
        if (sx < 0) sx += 1; sx *= W * 2; if (sx > W * 1.5) sx -= W * 2;
        const sy = (0.5 - dec / 180) * H, dw = 30 + rng(i * 3.3) * 60;
        const dg = c.createRadialGradient(sx, sy, 0, sx, sy, dw);
        dg.addColorStop(0, "rgba(2,3,8,0.06)"); dg.addColorStop(0.5, "rgba(2,3,8,0.03)");
        dg.addColorStop(1, "transparent");
        c.fillStyle = dg; c.beginPath(); c.arc(sx, sy, dw, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }

    /* ══ RESIZE ══ */
    let needsBgRender = true;
    let lastBgBucket = -1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight; // ← VIEWPORT only!
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      needsBgRender = true;
    };
    resize();
    window.addEventListener("resize", resize);

    let t = 0;
    const startTime = Date.now();
    let lastFrameTime = 0;
    const isMobileDevice = window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent);
    const FRAME_BUDGET = isMobileDevice ? 50 : 30; // ~20fps mobile, ~30fps desktop
    let isPageVisible = true;

    // Page Visibility — pause rendering when hidden
    const handleVisibility = () => { isPageVisible = !document.hidden; };
    document.addEventListener("visibilitychange", handleVisibility);

    /* ══ DRAW LOOP ══ */
    const draw = (now: number) => {
      animId = requestAnimationFrame(draw);

      if (!isPageVisible) return;

      // Cap frame rate
      if (now - lastFrameTime < FRAME_BUDGET) return;
      lastFrameTime = now;
      t++;

      const elapsed = (Date.now() - startTime) / 1000;
      const siderealOffset = (elapsed * 0.003) % (2 * Math.PI);

      // Re-render static BG only when needed
      const bucket = Math.floor(siderealOffset * 100);
      if (needsBgRender || bucket !== lastBgBucket) {
        renderBackground(siderealOffset);
        lastBgBucket = bucket;
        needsBgRender = false;
      }

      // Blit static background
      ctx.drawImage(bgCanvas, 0, 0, bgCanvas.width, bgCanvas.height, 0, 0, W, H);

      /* ═══ STARS ═══ */
      for (let si = 0; si < stars.length; si++) {
        const s = stars[si];
        // Mobile: skip faint stars (mag > 4.0) to reduce draw calls by ~60%
        if (isMobileDevice && s.mag > 4.0) continue;
        const raRad = s.ra * (Math.PI / 12) + siderealOffset;
        let sx = ((raRad / (2 * Math.PI)) % 1);
        if (sx < 0) sx += 1;
        sx *= W * 2;
        if (sx > W) sx -= W * 2;
        if (sx < -20 || sx > W + 20) continue;

        const sy = (0.5 - s.dec / 180) * H;
        if (sy < -20 || sy > H + 20) continue;

        const altitude = 1.0 - sy / H;
        const scintStrength = 0.2 + (1.0 - altitude) * 0.45;
        const twinkle = 1.0 - scintStrength * 0.5 * (1 + Math.sin(t * s.twinkleSpeed * 1.2 + s.twinklePhase));
        const alpha = Math.min(1.0, s.flux * 0.8) * twinkle;
        if (alpha < 0.02) continue;

        const extinction = altitude < 0.1 ? altitude / 0.1 : 1.0;
        const fa = alpha * extinction;
        if (fa < 0.02) continue;

        const radius = s.baseR * (0.85 + twinkle * 0.15);

        if (s.mag < 3.0) {
          // Bright star: enhanced glow + gradient core (bigger = stronger glow)
          const brightFactor = Math.max(0, 3.0 - s.mag);
          const glowR = radius * (6 + brightFactor * 3);
          const glowA = fa * (0.12 + brightFactor * 0.04);
          const gg = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
          gg.addColorStop(0, `rgba(${s.colorStr},${glowA})`);
          gg.addColorStop(0.2, `rgba(${s.colorStr},${glowA * 0.5})`);
          gg.addColorStop(0.5, `rgba(${s.colorStr},${glowA * 0.15})`);
          gg.addColorStop(1, "transparent");
          ctx.fillStyle = gg;
          ctx.beginPath(); ctx.arc(sx, sy, glowR, 0, Math.PI * 2); ctx.fill();

          if (s.mag < 1.5) {
            const spikeLen = radius * (15 + (1.5 - s.mag) * 10);
            ctx.strokeStyle = `rgba(${s.colorStr},${fa * 0.25})`;
            ctx.lineWidth = 0.7;
            for (let i = 0; i < 4; i++) {
              const ang = (i / 4) * Math.PI + 0.3;
              const cos = Math.cos(ang), sin = Math.sin(ang);
              ctx.beginPath();
              ctx.moveTo(sx - cos * spikeLen, sy - sin * spikeLen);
              ctx.lineTo(sx + cos * spikeLen, sy + sin * spikeLen);
              ctx.stroke();
            }
          }

          const cg = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 2.0);
          cg.addColorStop(0, `rgba(255,255,255,${fa})`);
          cg.addColorStop(0.25, `rgba(${s.colorStr},${fa * 0.9})`);
          cg.addColorStop(0.6, `rgba(${s.colorStr},${fa * 0.35})`);
          cg.addColorStop(1, "transparent");
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.arc(sx, sy, radius * 2.0, 0, Math.PI * 2); ctx.fill();
        } else {
          // Faint star: simple circle (no gradient)
          ctx.fillStyle = `rgba(${s.colorStr},${fa})`;
          ctx.beginPath(); ctx.arc(sx, sy, radius, 0, Math.PI * 2); ctx.fill();
        }
      }

      /* Moon removed — deep space theme */

      /* ═══ SHOOTING STARS ═══ */
      // Skip on mobile to save GPU
      if (!isMobileDevice) {
      nextShoot--;
      if (nextShoot <= 0) {
        shooters.push({
          x: Math.random() * W * 0.8 + W * 0.1,
          y: Math.random() * H * 0.3,
          angle: 0.3 + Math.random() * 0.8,
          speed: 7 + Math.random() * 9,
          len: 100 + Math.random() * 140,
          life: 0, maxLife: 25 + Math.random() * 30,
          brightness: 0.5 + Math.random() * 0.5,
        });
        nextShoot = 250 + Math.floor(Math.random() * 500);
      }

      for (let i = shooters.length - 1; i >= 0; i--) {
        const sh = shooters[i];
        sh.x += Math.cos(sh.angle) * sh.speed;
        sh.y += Math.sin(sh.angle) * sh.speed;
        sh.life++;
        const prog = sh.life / sh.maxLife;
        const a = sh.brightness * (prog < 0.2 ? prog / 0.2 : 1 - (prog - 0.2) / 0.8);
        if (a <= 0 || sh.life > sh.maxLife) { shooters.splice(i, 1); continue; }

        const tailX = sh.x - Math.cos(sh.angle) * sh.len * (1 - prog * 0.4);
        const tailY = sh.y - Math.sin(sh.angle) * sh.len * (1 - prog * 0.4);
        const sg = ctx.createLinearGradient(tailX, tailY, sh.x, sh.y);
        sg.addColorStop(0, "transparent");
        sg.addColorStop(0.5, `rgba(180,200,255,${a * 0.2})`);
        sg.addColorStop(0.85, `rgba(220,230,255,${a * 0.6})`);
        sg.addColorStop(1, `rgba(255,255,255,${a})`);
        ctx.strokeStyle = sg; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(sh.x, sh.y); ctx.stroke();

        const hg = ctx.createRadialGradient(sh.x, sh.y, 0, sh.x, sh.y, 5);
        hg.addColorStop(0, `rgba(255,255,255,${a})`); hg.addColorStop(1, "transparent");
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(sh.x, sh.y, 5, 0, Math.PI * 2); ctx.fill();
      }
      } // end if (!isMobileDevice) — shooting stars

      /* ═══ SUBTLE AIRGLOW — deep space glow ═══ */
      ctx.save();
      ctx.globalAlpha = 0.008 + 0.002 * Math.sin(t * 0.004);
      const ag = ctx.createRadialGradient(W * 0.5, H * 0.15, 0, W * 0.5, H * 0.15, W * 0.5);
      ag.addColorStop(0, "rgba(20,10,40,1)");
      ag.addColorStop(0.5, "rgba(10,5,25,0.4)");
      ag.addColorStop(1, "transparent");
      ctx.fillStyle = ag;
      ctx.fillRect(0, 0, W, H * 0.5);
      ctx.restore();
    };

    /* ── Moon ── */
    function drawMoon(ctx: CanvasRenderingContext2D, W: number) {
      // Skip on mobile — expensive radial gradients
      if (isMobileDevice) return;
      const mx = MOON.xFrac * W, my = MOON.yAbs, mr = MOON.radius;

      for (let layer = 4; layer >= 0; layer--) {
        const lr = mr * (1 + layer * 1.4);
        const la = [0.025, 0.035, 0.05, 0.08, 0.15][layer];
        const mg = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, lr);
        mg.addColorStop(0, `rgba(190,200,220,${la})`);
        mg.addColorStop(0.5, `rgba(140,150,190,${la * 0.3})`);
        mg.addColorStop(1, "transparent");
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mx, my, lr, 0, Math.PI * 2); ctx.fill();
      }

      const bg = ctx.createRadialGradient(mx - mr * 0.2, my - mr * 0.2, 0, mx, my, mr);
      bg.addColorStop(0, "#e5e1dc"); bg.addColorStop(0.3, "#d5d0ca");
      bg.addColorStop(0.7, "#bbb5ac"); bg.addColorStop(0.9, "#9a948c"); bg.addColorStop(1, "#7a7570");
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fillStyle = bg; ctx.fill();

      ctx.save();
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.clip();
      for (const seed of MOON.craterSeeds) {
        const cx = mx + (rng(seed) - 0.5) * mr * 1.5;
        const cy = my + (rng(seed + 1) - 0.5) * mr * 1.5;
        const cr = rng(seed + 2) * mr * 0.2 + mr * 0.04;
        const dist = Math.hypot(cx - mx, cy - my) / mr;
        if (dist > 1.1) continue;
        const cg = ctx.createRadialGradient(cx - cr * 0.15, cy - cr * 0.15, 0, cx, cy, cr);
        cg.addColorStop(0, `rgba(70,65,60,${0.22 - dist * 0.04})`);
        cg.addColorStop(0.6, `rgba(90,85,78,${0.12 - dist * 0.02})`);
        cg.addColorStop(1, "transparent");
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
      }
      const mariaData = [[-0.15,-0.25,0.35],[0.2,-0.1,0.25],[-0.05,0.15,0.2],[0.25,0.3,0.17]];
      for (const [ox, oy, or] of mariaData) {
        const mmx = mx + ox * mr, mmy = my + oy * mr, mmr = or * mr;
        const mg = ctx.createRadialGradient(mmx, mmy, 0, mmx, mmy, mmr);
        mg.addColorStop(0, "rgba(60,58,52,0.14)"); mg.addColorStop(0.5, "rgba(70,67,60,0.07)");
        mg.addColorStop(1, "transparent");
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mmx, mmy, mmr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.clip();
      const tg = ctx.createLinearGradient(mx + mr * 0.3, 0, mx + mr * 1.3, 0);
      tg.addColorStop(0, "transparent"); tg.addColorStop(0.3, "rgba(4,4,12,0.12)");
      tg.addColorStop(0.6, "rgba(2,2,8,0.30)"); tg.addColorStop(1, "rgba(1,1,5,0.60)");
      ctx.fillStyle = tg;
      ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
      ctx.restore();

      ctx.save(); ctx.globalAlpha = 0.02;
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2, rl = mr * 3.5;
        const lg = ctx.createLinearGradient(mx, my, mx + Math.cos(ang) * rl, my + Math.sin(ang) * rl);
        lg.addColorStop(0, "rgba(200,210,235,0.3)"); lg.addColorStop(0.3, "rgba(180,190,215,0.08)");
        lg.addColorStop(1, "transparent");
        ctx.strokeStyle = lg; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mx + Math.cos(ang) * mr, my + Math.sin(ang) * mr);
        ctx.lineTo(mx + Math.cos(ang) * rl, my + Math.sin(ang) * rl);
        ctx.stroke();
      }
      ctx.restore();
    }

    animId = requestAnimationFrame(draw);

    const ro = new ResizeObserver(resize);
    ro.observe(document.documentElement);

    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" style={{ willChange: "transform" }} />;
}
