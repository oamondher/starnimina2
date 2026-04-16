"use client";
import { useEffect, useRef, useCallback, useState } from "react";

const DEFAULT_STARMAP_BG = "/media/starmap-old-bg.jpeg";

export const STARMAP_BACKGROUNDS = [
  { value: "default", label: "Default", src: "/media/starmap-old-bg.jpeg", thumb: "/media/starmap-old-bg.jpeg" },
] as const;

export type MapBg = typeof STARMAP_BACKGROUNDS[number]["value"];

export type MapDesign = "midnight" | "navy" | "warm";

export interface CircularStarMapProps {
  stars: { ra: number; dec: number; mag: number; spect: string | null; constellation: string | null; properName: string | null }[];
  lat: number;
  lng: number;
  date: string;
  time?: string;
  topText?: string;
  bottomText?: string;
  locationLabel?: string;
  design?: MapDesign;
  size?: number;
  highlightStar?: { ra: number; dec: number; name: string } | null;
  intimateMessage?: string;
  bgImage?: string;
}

const ACCENTS: Record<MapDesign, { text: string }> = {
  midnight: { text: "#e0d8c8" },
  navy:     { text: "#b0c4e8" },
  warm:     { text: "#e8d8c0" },
};

/* ================================================================
   StarMap — Full A4 background image with client text at the bottom
   The background already contains the printed star chart.
   ================================================================ */
export default function CircularStarMap({
  date,
  time = "22:00",
  topText = "",
  bottomText = "",
  locationLabel = "",
  design = "midnight",
  size = 800,
  highlightStar = null,
  intimateMessage = "",
  bgImage,
}: CircularStarMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);

  /* Load background image */
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setBgImg(img);
    img.src = bgImage || DEFAULT_STARMAP_BG;
  }, [bgImage]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // A4 portrait ratio ~1:1.414
    const W = size;
    const H = Math.round(size * 1.414);
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ACCENTS[design];

    /* ======== BACKGROUND IMAGE — cover full canvas ======== */
    if (bgImg) {
      const imgAR = bgImg.naturalWidth / bgImg.naturalHeight;
      const canvasAR = W / H;
      let drawW: number, drawH: number, drawX: number, drawY: number;
      if (imgAR > canvasAR) {
        drawH = H; drawW = H * imgAR; drawX = -(drawW - W) / 2; drawY = 0;
      } else {
        drawW = W; drawH = W / imgAR; drawX = 0; drawY = -(drawH - H) / 2;
      }
      ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
    } else {
      ctx.fillStyle = "#050510";
      ctx.fillRect(0, 0, W, H);
    }

    /* ======== GRADIENT OVERLAY at bottom for text readability ======== */
    const grad = ctx.createLinearGradient(0, H * 0.55, 0, H);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.3, "rgba(0,0,0,0.25)");
    grad.addColorStop(0.6, "rgba(0,0,0,0.55)");
    grad.addColorStop(1, "rgba(0,0,0,0.80)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.55, W, H * 0.45);

    const CX = W / 2;

    /* ======== STAR NAME (topText) — main title at ~70% ======== */
    if (topText) {
      const nameSize = Math.max(18, W * 0.045);
      ctx.save();
      ctx.font = `bold ${nameSize}px "Playfair Display", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const nameY = H * 0.70;
      const nameText = topText.toUpperCase();

      // Golden glow
      ctx.shadowColor = "rgba(251, 191, 36, 0.4)";
      ctx.shadowBlur = 15;
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(nameText, CX, nameY);

      // Crisp overlay
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fcd34d";
      ctx.fillText(nameText, CX, nameY);
      ctx.restore();

      // Decorative line under the name
      const lineW = Math.min(W * 0.5, 200);
      ctx.save();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      const ly = nameY + nameSize * 0.7;
      ctx.moveTo(CX - lineW / 2, ly);
      ctx.lineTo(CX + lineW / 2, ly);
      ctx.stroke();
      // Small diamond in center
      ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
      ctx.beginPath();
      ctx.moveTo(CX, ly - 3);
      ctx.lineTo(CX + 3, ly);
      ctx.lineTo(CX, ly + 3);
      ctx.lineTo(CX - 3, ly);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /* ======== INTIMATE MESSAGE — at ~78% ======== */
    if (intimateMessage && intimateMessage.trim()) {
      const msg = intimateMessage.trim();
      const msgSize = Math.max(11, W * 0.022);
      ctx.save();
      ctx.font = `italic 300 ${msgSize}px "Playfair Display", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const maxW = W * 0.75;

      // Word wrap
      const words = msg.split(" ");
      const lines: string[] = [];
      let cur = "";
      for (const w of words) {
        const test = cur ? cur + " " + w : w;
        if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
        else cur = test;
      }
      if (cur) lines.push(cur);

      const lineH = msgSize * 1.65;
      const msgY = H * 0.765;

      // Subtle backdrop frame
      const frameW = maxW + 30;
      const frameH = lines.length * lineH + 18;
      const frameX = CX - frameW / 2;
      const frameY = msgY - 9;
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      roundRect(ctx, frameX, frameY, frameW, frameH, 8);
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.12)";
      ctx.lineWidth = 0.6;
      roundRect(ctx, frameX, frameY, frameW, frameH, 8);
      ctx.stroke();

      // Decorative quotes
      ctx.font = `${Math.max(8, W * 0.012)}px Georgia, serif`;
      ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
      ctx.fillText("\u00AB \u00BB", CX, msgY - 12);

      // Message text
      ctx.font = `italic 300 ${msgSize}px "Playfair Display", Georgia, serif`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], CX, msgY + i * lineH);
      }
      ctx.restore();
    }

    /* ======== BOTTOM TEXT (subtitle) — at ~85% ======== */
    if (bottomText) {
      const subSize = Math.max(10, W * 0.02);
      ctx.save();
      ctx.font = `italic ${subSize}px "Playfair Display", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = colors.text;
      ctx.globalAlpha = 0.8;
      ctx.fillText(bottomText, CX, H * 0.855);
      ctx.restore();
    }

    /* ======== DATE & LOCATION — at ~90% ======== */
    {
      const [y, m, d] = (date || "2024-06-15").split("-").map(Number);
      const [hh, mm] = (time || "22:00").split(":").map(Number);
      const dt = new Date(y, m - 1, d, hh, mm, 0);
      const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
      const dateStr = `${months[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
      const infoText = [locationLabel, dateStr].filter(Boolean).join("  \u2022  ");

      if (infoText) {
        const infoSize = Math.max(9, W * 0.016);
        ctx.save();
        ctx.font = `${infoSize}px "Helvetica Neue", Helvetica, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const infoY = H * 0.905;
        const tw = ctx.measureText(infoText).width;
        const pillW = tw + 30;
        const pillH = infoSize * 2.2;
        const pillX = CX - pillW / 2;
        const pillY = infoY - pillH / 2;
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(251, 191, 36, 0.1)";
        ctx.lineWidth = 0.5;
        roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
        ctx.stroke();
        ctx.fillStyle = colors.text;
        ctx.globalAlpha = 0.75;
        ctx.fillText(infoText, CX, infoY);
        ctx.restore();
      }
    }

    /* ======== COORDINATES — at ~95% ======== */
    if (highlightStar) {
      const coordSize = Math.max(8, W * 0.013);
      ctx.save();
      ctx.font = `${coordSize}px "Helvetica Neue", Helvetica, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const coordY = H * 0.955;
      const coordText = `RA ${highlightStar.ra.toFixed(4)}h  \u2022  DEC ${highlightStar.dec.toFixed(4)}\u00B0  \u2022  \u2605 ${highlightStar.name}`;
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillText(coordText, CX, coordY);
      ctx.restore();
    }

  }, [date, time, topText, bottomText, locationLabel, design, size, highlightStar, intimateMessage, bgImg]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="rounded-lg w-full h-auto"
      style={{ maxWidth: size, aspectRatio: "1 / 1.414", display: "block" }}
    />
  );
}

/* ─── Helpers ─── */
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
