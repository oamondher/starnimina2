"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Lightweight SVG charts for the admin (no chart library).
 * One measure per chart, thin marks, recessive grid, hover crosshair + tooltip.
 */

const GOLD = "#d9b85c";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

export type Point = { date: string; value: number };

export function AreaChart({
  data, format, height = 240, emptyLabel,
}: { data: Point[]; format: (v: number) => string; height?: number; emptyLabel?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 44, r: 12, t: 14, b: 26 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const n = data.length;
  const x = (i: number) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const empty = data.every((d) => d.value === 0);

  const { line, area } = useMemo(() => {
    if (!n) return { line: "", area: "" };
    // smooth monotone-ish curve
    const pts = data.map((d, i) => [x(i), y(d.value)] as const);
    let l = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const cx = (x0 + x1) / 2;
      l += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    }
    const a = `${l} L${pts[pts.length - 1][0]},${pad.t + ih} L${pts[0][0]},${pad.t + ih} Z`;
    return { line: l, area: a };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, width, height, max]);

  const ticks = [0, 0.5, 1].map((f) => f * max);
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 70))));
  const fmtDay = (s: string) => {
    const [, m, d] = s.split("-");
    return `${d}/${m}`;
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.round(((px - pad.l) / iw) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const h = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="relative w-full select-none">
      <svg
        width={width}
        height={height}
        className="block"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label="Évolution sur la période"
      >
        <defs>
          <linearGradient id="sn-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GOLD} stopOpacity="0.28" />
            <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.06)" strokeDasharray={i === 0 ? undefined : "3 4"} />
            <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="10.5" fill="rgba(255,255,255,0.38)">{format(t)}</text>
          </g>
        ))}

        {data.map((d, i) => ((i % labelEvery === 0 && n - 1 - i >= labelEvery * 0.6) || i === n - 1) && (
          <text key={d.date} x={x(i)} y={height - 6} textAnchor="middle" fontSize="10.5" fill="rgba(255,255,255,0.38)">{fmtDay(d.date)}</text>
        ))}

        {!empty && <path d={area} fill="url(#sn-area)" />}
        <path d={line} fill="none" stroke={empty ? "rgba(255,255,255,0.18)" : GOLD} strokeWidth="2" strokeLinecap="round" />

        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="rgba(255,255,255,0.22)" />
            <circle cx={x(hover)} cy={y(h.value)} r="5" fill={GOLD} stroke="#0b0b12" strokeWidth="2" />
          </g>
        )}
      </svg>

      {empty && emptyLabel && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-[12px] text-white/40 bg-[#0b0b12]/80 px-3 py-1.5 rounded-full border border-white/[0.06]">{emptyLabel}</span>
        </div>
      )}

      {h && hover !== null && (
        <div
          className="absolute pointer-events-none z-10 rounded-lg border border-white/10 bg-[#11111b]/95 backdrop-blur px-3 py-2 shadow-xl"
          style={{
            left: Math.min(width - 150, Math.max(0, x(hover) - 70)),
            top: Math.max(0, y(h.value) - 62),
          }}
        >
          <p className="text-[10.5px] text-white/45">{new Date(h.date + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long" })}</p>
          <p className="text-[13px] font-semibold text-white tabular-nums">{format(h.value)}</p>
        </div>
      )}
    </div>
  );
}

/** Ranked horizontal bars — identity in the label, magnitude in the bar */
export function BarList({
  rows, format, empty = "Aucune donnée sur la période",
}: { rows: { label: string; value: number; sub?: string }[]; format: (v: number) => string; empty?: string }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (!rows.length || max === 0) return <p className="text-[12.5px] text-white/40 py-6 text-center">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="group" title={`${r.label} : ${format(r.value)}${r.sub ? ` · ${r.sub}` : ""}`}>
          <div className="flex items-baseline justify-between gap-3 mb-1.5">
            <span className="text-[12.5px] text-white/80 truncate">{r.label}</span>
            <span className="text-[12.5px] text-white tabular-nums font-medium shrink-0">
              {format(r.value)}{r.sub && <span className="text-white/40 font-normal ms-1.5">{r.sub}</span>}
            </span>
          </div>
          <div className="h-[6px] rounded-full bg-white/[0.05] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8a6d22] via-[#c9a84c] to-[#f0d78c] transition-[width] duration-700 group-hover:brightness-110"
              style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
