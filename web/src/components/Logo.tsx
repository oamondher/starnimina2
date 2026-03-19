"use client";

import { useId } from "react";

interface LogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
  color?: string;
  glowColor?: string;
}

/**
 * StarNomina Logo — a celestial compass rose / starburst emblem.
 * Renders as inline SVG. Can be used in Navbar, Footer, & Certificate.
 */
export default function Logo({
  size = 40,
  className = "",
  showText = true,
  color = "#d4a84c",
  glowColor = "#ffd97a",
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
      >
        <defs>
          <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={glowColor} stopOpacity="0.4" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={glowColor} />
            <stop offset="50%" stopColor={color} />
            <stop offset="100%" stopColor={glowColor} />
          </linearGradient>
        </defs>

        {/* Background glow */}
        <circle cx="50" cy="50" r="48" fill={`url(#${id}-glow)`} />

        {/* Outer ring */}
        <circle cx="50" cy="50" r="44" stroke={color} strokeWidth="1.2" fill="none" opacity="0.4" />
        <circle cx="50" cy="50" r="40" stroke={color} strokeWidth="0.5" fill="none" opacity="0.2" />

        {/* Compass tick marks */}
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const isMajor = deg % 90 === 0;
          const r1 = isMajor ? 36 : 39;
          const r2 = 44;
          const rnd = (n: number) => Math.round(n * 10000) / 10000;
          return (
            <line
              key={deg}
              x1={rnd(50 + Math.cos(rad) * r1)}
              y1={rnd(50 + Math.sin(rad) * r1)}
              x2={rnd(50 + Math.cos(rad) * r2)}
              y2={rnd(50 + Math.sin(rad) * r2)}
              stroke={color}
              strokeWidth={isMajor ? 1.8 : 0.8}
              opacity={isMajor ? 0.8 : 0.35}
            />
          );
        })}

        {/* 8-point starburst */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const isPrimary = deg % 90 === 0;
          const len = isPrimary ? 30 : 18;
          const rnd = (n: number) => Math.round(n * 10000) / 10000;
          return (
            <line
              key={`star-${deg}`}
              x1={50}
              y1={50}
              x2={rnd(50 + Math.cos(rad) * len)}
              y2={rnd(50 + Math.sin(rad) * len)}
              stroke={`url(#${id}-ring)`}
              strokeWidth={isPrimary ? 2 : 1}
              opacity={isPrimary ? 0.9 : 0.5}
              strokeLinecap="round"
            />
          );
        })}

        {/* Central star shape */}
        <polygon
          points="50,30 54,44 68,44 56,52 60,66 50,57 40,66 44,52 32,44 46,44"
          fill={color}
          opacity="0.9"
        />

        {/* Inner bright core */}
        <circle cx="50" cy="50" r="5" fill={glowColor} opacity="0.9" />
        <circle cx="50" cy="50" r="3" fill="#fff" opacity="0.8" />

        {/* N indicator at top */}
        <text
          x="50"
          y="15"
          textAnchor="middle"
          fill={color}
          fontSize="8"
          fontWeight="bold"
          fontFamily="'Helvetica Neue', sans-serif"
          opacity="0.7"
        >
          N
        </text>

        {/* Small dots at cardinal points */}
        <circle cx="50" cy="8" r="1.5" fill={color} opacity="0.6" />
        <circle cx="92" cy="50" r="1.5" fill={color} opacity="0.4" />
        <circle cx="50" cy="92" r="1.5" fill={color} opacity="0.4" />
        <circle cx="8" cy="50" r="1.5" fill={color} opacity="0.4" />
      </svg>

      {showText && (
        <span className="flex flex-col leading-none">
          <span
            className="font-playfair font-bold tracking-wide"
            style={{ color, fontSize: size * 0.45, lineHeight: 1 }}
          >
            StarNomina
          </span>
          <span
            className="tracking-[0.25em] uppercase"
            style={{ color, opacity: 0.5, fontSize: size * 0.18, lineHeight: 1.6 }}
          >
            Star Registry
          </span>
        </span>
      )}
    </span>
  );
}

/**
 * Draw the StarNomina logo directly on a Canvas2D context.
 * Used by CertificatePreview.
 */
export function drawLogoOnCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  glow: string,
) {
  ctx.save();

  /* Glow */
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.4);
  g.addColorStop(0, `${glow}30`);
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.4, 0, Math.PI * 2);
  ctx.fill();

  /* Outer ring */
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = `${color}70`;
  ctx.lineWidth = radius * 0.025;
  ctx.stroke();

  /* Inner ring */
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.9, 0, Math.PI * 2);
  ctx.strokeStyle = `${color}30`;
  ctx.lineWidth = radius * 0.012;
  ctx.stroke();

  /* Compass tick marks */
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const major = i % 3 === 0;
    const r1 = major ? radius * 0.82 : radius * 0.88;
    const r2 = radius;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
    ctx.strokeStyle = major ? `${color}cc` : `${color}50`;
    ctx.lineWidth = major ? radius * 0.04 : radius * 0.02;
    ctx.stroke();
  }

  /* 8-point starburst rays */
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const primary = i % 2 === 0;
    const len = primary ? radius * 0.68 : radius * 0.42;
    const lg = ctx.createLinearGradient(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
    lg.addColorStop(0, `${glow}cc`);
    lg.addColorStop(1, `${color}20`);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
    ctx.strokeStyle = lg;
    ctx.lineWidth = primary ? radius * 0.045 : radius * 0.025;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  /* 5-point star */
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? radius * 0.4 : radius * 0.18;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  /* Core glow */
  const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.12);
  cg.addColorStop(0, "#ffffff");
  cg.addColorStop(0.5, glow);
  cg.addColorStop(1, "transparent");
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.12, 0, Math.PI * 2);
  ctx.fill();

  /* N label */
  ctx.font = `bold ${radius * 0.14}px 'Helvetica Neue', sans-serif`;
  ctx.fillStyle = `${color}aa`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", cx, cy - radius * 0.85);

  ctx.restore();
}
