"use client";
import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

/* ─── Constants ─── */
const DAYS_FR = ["L", "M", "M", "J", "V", "S", "D"];
const MONTHS_FR = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
];

interface ElegantCalendarProps {
  value: string; // ISO yyyy-mm-dd
  onChange: (iso: string) => void;
  className?: string;
}

/**
 * Premium, minimalist date picker — Apple-style.
 * Clean monochrome surface, subtle gold accent, compact footprint.
 * No decorative particles or emoji: pure modern-luxe.
 */
export default function ElegantCalendar({ value, onChange, className }: ElegantCalendarProps) {
  const today = new Date();
  const selected = value ? new Date(value + "T00:00:00") : null;

  const [viewYear, setViewYear] = useState(selected?.getFullYear() ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(selected?.getMonth() ?? today.getMonth());
  const [direction, setDirection] = useState(0); // -1 prev, 1 next
  const [showYearPicker, setShowYearPicker] = useState(false);

  /* ─── Navigation ─── */
  const goNext = useCallback(() => {
    setDirection(1);
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  }, [viewMonth]);

  const goBack = useCallback(() => {
    setDirection(-1);
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  }, [viewMonth]);

  /* ─── Build grid ─── */
  const grid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    let startDay = firstDay.getDay() - 1; // Mon=0
    if (startDay < 0) startDay = 6;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: { day: number; current: boolean; iso: string }[] = [];

    // prev month fill
    for (let i = startDay - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const m = viewMonth === 0 ? 11 : viewMonth - 1;
      const y = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({ day: d, current: false, iso: `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` });
    }
    // current month
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, current: true, iso: `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` });
    }
    // fill next month
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const m = viewMonth === 11 ? 0 : viewMonth + 1;
      const y = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({ day: d, current: false, iso: `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const isSelected = (iso: string) => value === iso;
  const isToday = (iso: string) => today.toISOString().slice(0, 10) === iso;

  return (
    <div
      className={`relative w-full max-w-[320px] rounded-2xl border border-white/10 bg-[#0b0b16]/90 backdrop-blur-xl shadow-[0_8px_40px_-12px_rgba(0,0,0,0.7)] ${className ?? ""}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <button
          type="button"
          onClick={() => setShowYearPicker(!showYearPicker)}
          className="text-[13px] font-semibold text-white tracking-tight hover:text-[#c9a84c] transition-colors"
        >
          {MONTHS_FR[viewMonth]} <span className="text-white/40">{viewYear}</span>
          <span className="text-white/30 text-[10px] ml-1">▼</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goBack}
            aria-label="Mois précédent"
            className="w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/[0.06] transition-colors active:scale-90"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Mois suivant"
            className="w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/[0.06] transition-colors active:scale-90"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Year/Month Picker */}
      {showYearPicker && (
        <div className="px-3 pb-3">
          {/* Year row */}
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={() => setViewYear(y => y - 1)} className="w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/[0.06]">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-white font-bold text-lg">{viewYear}</span>
            <button type="button" onClick={() => setViewYear(y => y + 1)} className="w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/[0.06]">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          {/* Month grid */}
          <div className="grid grid-cols-4 gap-1.5">
            {MONTHS_FR.map((m, i) => (
              <button
                key={i}
                type="button"
                onClick={() => { setViewMonth(i); setShowYearPicker(false); }}
                className={`py-2 rounded-lg text-[11px] font-medium transition-all ${
                  i === viewMonth
                    ? "bg-[#c9a84c]/20 text-[#c9a84c] border border-[#c9a84c]/30"
                    : "text-white/60 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {m.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Day headers */}
      <div className="grid grid-cols-7 px-3">
        {DAYS_FR.map((d, i) => (
          <div key={i} className="text-center text-[10px] font-medium text-white/30 uppercase py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${viewYear}-${viewMonth}`}
          initial={{ opacity: 0, x: direction * 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -16 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="grid grid-cols-7 gap-0.5 px-3 pb-3"
        >
          {grid.map((cell, i) => {
            const sel = isSelected(cell.iso);
            const tod = isToday(cell.iso);
            return (
              <button
                key={i}
                type="button"
                onClick={() => onChange(cell.iso)}
                className={`
                  relative w-full aspect-square rounded-full flex items-center justify-center text-[13px] transition-colors duration-150
                  ${!cell.current ? "text-white/20" : sel ? "text-black font-semibold" : "text-white/80 hover:bg-white/[0.06]"}
                `}
              >
                {sel && (
                  <motion.div
                    layoutId="cal-selected"
                    className="absolute inset-[3px] rounded-full bg-gradient-to-b from-[#f5e6a8] to-[#dbc782]"
                    transition={{ type: "spring", stiffness: 500, damping: 34 }}
                  />
                )}
                <span className="relative z-10">{cell.day}</span>
                {tod && !sel && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#dbc782]" />
                )}
              </button>
            );
          })}
        </motion.div>
      </AnimatePresence>

      {/* Selected date footer */}
      <AnimatePresence initial={false}>
        {value && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-white/[0.06]"
          >
            <div className="px-4 py-2.5 text-center">
              <span className="text-[11px] text-white/60 capitalize">
                {selected?.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
