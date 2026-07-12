"use client";
import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

/* ─── Petal particle (falling flowers) ─── */
function FallingPetals() {
  const petals = useMemo(() =>
    Array.from({ length: 12 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 3,
      duration: 3 + Math.random() * 3,
      size: 8 + Math.random() * 10,
      rotation: Math.random() * 360,
      emoji: ["🌸", "✨", "🪷", "💫"][Math.floor(Math.random() * 4)],
    })), []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {petals.map(p => (
        <motion.span
          key={p.id}
          className="absolute text-opacity-60 select-none"
          style={{ left: `${p.left}%`, fontSize: p.size, rotate: p.rotation }}
          initial={{ top: "-10%", opacity: 0 }}
          animate={{ top: "110%", opacity: [0, 0.7, 0.5, 0], rotate: p.rotation + 180 }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeInOut" }}
        >
          {p.emoji}
        </motion.span>
      ))}
    </div>
  );
}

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
}

export default function ElegantCalendar({ value, onChange, className }: ElegantCalendarProps) {
  const today = new Date();
  const selected = value ? new Date(value + "T00:00:00") : null;

  const [viewYear, setViewYear] = useState(selected?.getFullYear() ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(selected?.getMonth() ?? today.getMonth());
  const [direction, setDirection] = useState(0); // -1 prev, 1 next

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
  const isToday = (iso: string) => {
    const t = today.toISOString().slice(0, 10);
    return t === iso;
  };

  return (
    <div className={`relative rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-br from-[#0a0a2a] via-[#0d0d30] to-[#10102a] shadow-2xl shadow-purple-500/10 ${className ?? ""}`}>
      {/* Ambient glow */}
      <div className="absolute -top-20 -right-20 w-40 h-40 bg-purple-500/10 blur-3xl rounded-full pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-pink-500/8 blur-3xl rounded-full pointer-events-none" />

      {/* Falling petals */}
      <FallingPetals />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-5 pb-3">
        <button
          onClick={goBack}
          className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/70 hover:text-white transition-all hover:scale-110 active:scale-95"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <motion.div
          key={`${viewYear}-${viewMonth}`}
          initial={{ opacity: 0, y: direction * 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-center gap-2"
        >
          <Sparkles className="w-3.5 h-3.5 text-yellow-400/70" />
          <span className="text-sm font-semibold text-white tracking-wide">
            {MONTHS_FR[viewMonth]} {viewYear}
          </span>
        </motion.div>

        <button
          onClick={goNext}
          className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/70 hover:text-white transition-all hover:scale-110 active:scale-95"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Day headers */}
      <div className="relative z-10 grid grid-cols-7 px-4 pb-2">
        {DAYS_FR.map(d => (
          <div key={d} className="text-center text-[10px] font-semibold text-gray-500 uppercase tracking-widest py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${viewYear}-${viewMonth}`}
          initial={{ opacity: 0, x: direction * 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -30 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="relative z-10 grid grid-cols-7 gap-1 px-4 pb-5"
        >
          {grid.map((cell, i) => {
            const sel = isSelected(cell.iso);
            const tod = isToday(cell.iso);
            return (
              <motion.button
                key={i}
                type="button"
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => onChange(cell.iso)}
                className={`
                  relative w-full aspect-square rounded-xl flex items-center justify-center text-sm font-medium transition-all duration-200
                  ${!cell.current ? "text-gray-600/50" : "text-gray-200 hover:text-white"}
                  ${sel ? "!text-black font-bold" : ""}
                  ${!sel && cell.current ? "hover:bg-white/8" : ""}
                  ${tod && !sel ? "ring-1 ring-yellow-400/40" : ""}
                `}
              >
                {sel && (
                  <motion.div
                    layoutId="cal-selected"
                    className="absolute inset-0.5 rounded-xl bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-400 shadow-lg shadow-amber-400/30"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{cell.day}</span>
                {sel && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1 -right-1 text-[10px]"
                  >
                    ✨
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </motion.div>
      </AnimatePresence>

      {/* Selected date display */}
      <AnimatePresence>
        {value && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="relative z-10 mx-4 mb-4 px-4 py-2.5 rounded-xl bg-gradient-to-r from-yellow-400/10 via-amber-400/5 to-transparent border border-yellow-400/20 flex items-center gap-2"
          >
            <span className="text-base">🌟</span>
            <span className="text-xs text-yellow-200/90 font-medium">
              {selected?.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
