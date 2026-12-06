"use client";

import { useId } from "react";

interface LogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
  /** Line under the wordmark. Pass an empty string to hide it. */
  tagline?: string;
  color?: string;
  glowColor?: string;
}

/* Shared geometry (viewBox 0 0 100 100) — keep SVG and canvas in sync. */
const MAIN_STAR = "M50 14 Q53.5 46.5 86 50 Q53.5 53.5 50 86 Q46.5 53.5 14 50 Q46.5 46.5 50 14Z";
const DIAG_STAR = "M50 28 Q52 48 72 50 Q52 52 50 72 Q48 52 28 50 Q48 48 50 28Z";
const ORBIT_TILT = -24;
/** Point on the orbit (t = 0) after the tilt, where the satellite sits. */
const SATELLITE = { x: 81.06, y: 36.17 };

/**
 * StarNomina logo — "Sceau céleste".
 * A concave four-point star inside a double ring, crossed by a tilted orbit
 * carrying one small satellite star: the named star and its place in the sky.
 */
export default function Logo({
  size = 40,
  className = "",
  showText = true,
  tagline = "Registre d'étoiles",
  color = "#d4a84c",
  glowColor = "#ffe2a0",
}: LogoProps) {
  const reactId = useId();
  const id = `sn-logo-${reactId.replace(/:/g, "")}`;
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0"
        role="img"
        aria-label="StarNomina"
      >
        <defs>
          <linearGradient id={`${id}-gold`} x1="20" y1="10" x2="80" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={glowColor} />
            <stop offset="55%" stopColor={color} />
            <stop offset="100%" stopColor="#a87a2c" />
          </linearGradient>
          <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={glowColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="50" cy="50" r="30" fill={`url(#${id}-halo)`} />

        {/* Double ring */}
        <circle cx="50" cy="50" r="46" stroke={`url(#${id}-gold)`} strokeWidth="1.6" />
        <circle cx="50" cy="50" r="41" stroke={color} strokeWidth="0.6" strokeDasharray="1 2.2" opacity="0.7" />

        {/* Orbit */}
        <ellipse
          cx="50" cy="50" rx="34" ry="12"
          stroke={color} strokeWidth="1" opacity="0.65"
          transform={`rotate(${ORBIT_TILT} 50 50)`}
        />

        {/* Stars */}
        <path d={DIAG_STAR} fill={color} opacity="0.45" transform="rotate(45 50 50)" />
        <path d={MAIN_STAR} fill={`url(#${id}-gold)`} />
        <circle cx="50" cy="50" r="3.4" fill="#fff8e6" />
        <circle cx={SATELLITE.x} cy={SATELLITE.y} r="2.2" fill={glowColor} />
      </svg>

      {showText && (
        <span className="flex flex-col leading-none">
          <span
            className="font-playfair font-semibold uppercase"
            style={{
              fontSize: size * 0.42,
              lineHeight: 1,
              letterSpacing: "0.14em",
              backgroundImage: `linear-gradient(180deg, ${glowColor}, ${color} 60%, #b8893a)`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            StarNomina
          </span>
          {tagline && (
            <span
              className="uppercase"
              style={{ color, opacity: 0.6, fontSize: Math.max(8, size * 0.2), letterSpacing: "0.3em", lineHeight: 1.7 }}
            >
              {tagline}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/**
 * Draw the StarNomina seal on a Canvas2D context (same geometry as the SVG).
 * `radius` is the outer ring radius.
 */
export function drawLogoOnCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  glow: string,
) {
  const s = radius / 46; // SVG units → pixels
  const P = (x: number, y: number): [number, number] => [cx + (x - 50) * s, cy + (y - 50) * s];

  ctx.save();

  /* Halo */
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30 * s);
  halo.addColorStop(0, `${glow}59`);
  halo.addColorStop(1, `${color}00`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 30 * s, 0, Math.PI * 2);
  ctx.fill();

  const gold = ctx.createLinearGradient(...P(20, 10), ...P(80, 90));
  gold.addColorStop(0, glow);
  gold.addColorStop(0.55, color);
  gold.addColorStop(1, "#a87a2c");

  /* Double ring */
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.arc(cx, cy, 46 * s, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.6 * s;
  ctx.setLineDash([1 * s, 2.2 * s]);
  ctx.beginPath();
  ctx.arc(cx, cy, 41 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  /* Orbit */
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 1 * s;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 34 * s, 12 * s, (ORBIT_TILT * Math.PI) / 180, 0, Math.PI * 2);
  ctx.stroke();

  /* Concave four-point star: tip radius r, control radius c */
  const star = (r: number, c: number, rot: number) => {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * Math.PI) / 2 - Math.PI / 2;
      const b = a + Math.PI / 2;
      const m = a + Math.PI / 4;
      const tip = [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
      const next = [cx + Math.cos(b) * r, cy + Math.sin(b) * r] as const;
      if (i === 0) ctx.moveTo(...tip);
      ctx.quadraticCurveTo(cx + Math.cos(m) * c, cy + Math.sin(m) * c, ...next);
    }
    ctx.closePath();
    ctx.fill();
  };

  ctx.globalAlpha = 0.45;
  ctx.fillStyle = color;
  star(22 * s, 2.83 * s, Math.PI / 4);

  ctx.globalAlpha = 1;
  ctx.fillStyle = gold;
  star(36 * s, 4.95 * s, 0);

  ctx.fillStyle = "#fff8e6";
  ctx.beginPath();
  ctx.arc(cx, cy, 3.4 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(...P(SATELLITE.x, SATELLITE.y), 2.2 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
