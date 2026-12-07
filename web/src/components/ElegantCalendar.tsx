"use client";
import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";

/* ─── Constants ─── */
const DAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MONTHS_FR = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
];

interface ElegantCalendarProps {
  value: string; // ISO yyyy-mm-dd
  onChange: (iso: string) => void;
  className?: string;
  /** Earliest selectable year in the year picker (default 1920) */
  minYear?: number;
  /** Latest selectable year in the year picker (default: this year + 10) */
  maxYear?: number;
}

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/**
 * Luxury date picker — black glass, gold accents.
 * Header « < Décembre 2023 > »: arrows change month, clicking the title opens
 * a month + year picker so a date decades away is two taps away.
 */
export default function ElegantCalendar({ value, onChange, className, minYear = 1920, maxYear }: ElegantCalendarProps) {
  const today = new Date();
  const lastYear = maxYear ?? today.getFullYear() + 10;
  const selected = value ? new Date(value + "T00:00:00") : null;

  const [viewYear, setViewYear] = useState(selected?.getFullYear() ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(selected?.getMonth() ?? today.getMonth());
  const [direction, setDirection] = useState(0);
  const [picker, setPicker] = useState<null | "year" | "month">(null);
  const yearListRef = useRef<HTMLDivElement>(null);

  // Follow external changes (e.g. restored draft) — adjust during render, no effect
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    const d = value ? new Date(value + "T00:00:00") : null;
    if (d && !isNaN(d.getTime())) { setViewYear(d.getFullYear()); setViewMonth(d.getMonth()); }
  }

  // Scroll the selected year into view when the year list opens
  useEffect(() => {
    if (picker !== "year") return;
    const el = yearListRef.current?.querySelector<HTMLElement>(`[data-year="${viewYear}"]`);
    el?.scrollIntoView({ block: "center" });
  }, [picker, viewYear]);

  const goNext = useCallback(() => {
    setDirection(1);
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => Math.min(lastYear, y + 1)); }
    else setViewMonth(m => m + 1);
  }, [viewMonth, lastYear]);

  const goBack = useCallback(() => {
    setDirection(-1);
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => Math.max(minYear, y - 1)); }
    else setViewMonth(m => m - 1);
  }, [viewMonth, minYear]);

  const grid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    let startDay = firstDay.getDay() - 1; // Mon=0
    if (startDay < 0) startDay = 6;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();
    const cells: { day: number; current: boolean; iso: string }[] = [];
    for (let i = startDay - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const m = viewMonth === 0 ? 11 : viewMonth - 1;
      const y = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({ day: d, current: false, iso: toIso(y, m, d) });
    }
    for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, current: true, iso: toIso(viewYear, viewMonth, d) });
    // complete the last week only (5 or 6 rows, no empty 6th row)
    const rows = Math.ceil(cells.length / 7);
    const remaining = rows * 7 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const m = viewMonth === 11 ? 0 : viewMonth + 1;
      const y = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({ day: d, current: false, iso: toIso(y, m, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());
  const years = useMemo(() => {
    const out: number[] = [];
    for (let y = lastYear; y >= minYear; y--) out.push(y);
    return out;
  }, [minYear, lastYear]);

  const pick = (iso: string, current: boolean) => {
    onChange(iso);
    if (!current) {
      const d = new Date(iso + "T00:00:00");
      setDirection(d < new Date(viewYear, viewMonth, 1) ? -1 : 1);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  };

  const navBtn = "w-10 h-10 rounded-full flex items-center justify-center text-[#e8c66a] hover:bg-[#c9a84c]/10 transition-colors active:scale-90 disabled:opacity-30";

  return (
    <div className={`relative w-full rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.05] to-white/[0.015] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] ${className ?? ""}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 sm:px-4 pt-3 pb-2">
        <button type="button" onClick={goBack} aria-label="Mois précédent" className={navBtn} disabled={viewYear === minYear && viewMonth === 0}>
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPicker(p => (p === "month" ? null : "month"))}
            aria-expanded={picker === "month"}
            className={`px-2.5 py-1.5 rounded-lg text-[17px] sm:text-lg font-medium tracking-tight transition-colors ${picker === "month" ? "text-[#f3d98b] bg-[#c9a84c]/10" : "text-white hover:text-[#f3d98b]"}`}
          >
            {MONTHS_FR[viewMonth]}
          </button>
          <button
            type="button"
            onClick={() => setPicker(p => (p === "year" ? null : "year"))}
            aria-expanded={picker === "year"}
            aria-label="Choisir l'année"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[17px] sm:text-lg font-medium tabular-nums transition-colors ${picker === "year" ? "text-[#f3d98b] bg-[#c9a84c]/10" : "text-white hover:text-[#f3d98b]"}`}
          >
            {viewYear}
            <ChevronDown className={`w-4 h-4 text-[#e8c66a]/80 transition-transform ${picker === "year" ? "rotate-180" : ""}`} />
          </button>
        </div>

        <button type="button" onClick={goNext} aria-label="Mois suivant" className={navBtn} disabled={viewYear === lastYear && viewMonth === 11}>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {picker === "year" ? (
          <motion.div
            key="years"
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="px-3 sm:px-4 pb-4"
          >
            <p className="text-[11px] text-white/45 text-center mb-2">Choisissez l&apos;année</p>
            <div ref={yearListRef} className="grid grid-cols-4 gap-2 max-h-[264px] overflow-y-auto pe-1 [scrollbar-width:thin]">
              {years.map(y => (
                <button
                  key={y}
                  data-year={y}
                  type="button"
                  onClick={() => { setViewYear(y); setPicker("month"); }}
                  className={`h-11 rounded-xl text-[15px] tabular-nums transition-all border ${
                    y === viewYear
                      ? "border-[#e8c66a] text-[#f3d98b] bg-[#c9a84c]/15 shadow-[0_0_16px_rgba(232,198,106,0.25)]"
                      : y === today.getFullYear()
                        ? "border-[#c9a84c]/35 text-white bg-white/[0.03] hover:border-[#c9a84c]/70"
                        : "border-white/[0.06] text-white/80 bg-white/[0.02] hover:border-[#c9a84c]/50 hover:text-white"
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </motion.div>
        ) : picker === "month" ? (
          <motion.div
            key="months"
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="px-3 sm:px-4 pb-4"
          >
            <p className="text-[11px] text-white/45 text-center mb-2">Choisissez le mois · {viewYear}</p>
            <div className="grid grid-cols-3 gap-2">
              {MONTHS_FR.map((m, i) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setDirection(i > viewMonth ? 1 : -1); setViewMonth(i); setPicker(null); }}
                  className={`h-11 rounded-xl text-[14px] transition-all border ${
                    i === viewMonth
                      ? "border-[#e8c66a] text-[#f3d98b] bg-[#c9a84c]/15 shadow-[0_0_16px_rgba(232,198,106,0.25)]"
                      : "border-white/[0.06] text-white/80 bg-white/[0.02] hover:border-[#c9a84c]/50 hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="days" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
            {/* Day headers */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 px-3 sm:px-4 pb-1">
              {DAYS_FR.map(d => (
                <div key={d} className="text-center text-[12px] sm:text-[13px] text-white/75 py-1.5">{d}</div>
              ))}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${viewYear}-${viewMonth}`}
                initial={{ opacity: 0, x: direction * 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -16 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="grid grid-cols-7 gap-1.5 sm:gap-2 px-3 sm:px-4 pb-4"
              >
                {grid.map((cell, i) => {
                  const sel = value === cell.iso;
                  const tod = todayIso === cell.iso;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => pick(cell.iso, cell.current)}
                      aria-pressed={sel}
                      aria-label={new Date(cell.iso + "T00:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                      className={`relative h-10 sm:h-11 rounded-[10px] flex items-center justify-center text-[15px] sm:text-[16px] tabular-nums transition-all duration-150
                        ${sel
                          ? "text-white font-semibold"
                          : cell.current
                            ? "text-white bg-white/[0.035] border border-white/[0.05] hover:border-[#c9a84c]/50 hover:bg-[#c9a84c]/[0.06]"
                            : "text-white/25 hover:text-white/50"}`}
                    >
                      {sel && (
                        <motion.span
                          layoutId="cal-selected"
                          className="absolute inset-0 m-auto w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 border-[#e8c66a] bg-[#c9a84c]/15 shadow-[0_0_18px_rgba(232,198,106,0.45),inset_0_0_10px_rgba(232,198,106,0.2)]"
                          transition={{ type: "spring", stiffness: 500, damping: 34 }}
                        />
                      )}
                      <span className="relative z-10">{cell.day}</span>
                      {tod && !sel && <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#e8c66a]" />}
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
