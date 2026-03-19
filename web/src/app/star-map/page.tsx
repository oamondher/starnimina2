"use client";
import { useState, useEffect, useRef, Suspense, lazy } from "react";
import { motion } from "framer-motion";
import {
  CalendarDays, MapPin, Type, Paintbrush, Download,
  Sparkles, ChevronDown, RotateCcw, Clock,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarField from "@/components/StarField";
import type { MapDesign } from "@/components/CircularStarMap";
import { useI18n } from "@/lib/i18n";

const CircularStarMap = lazy(() => import("@/components/CircularStarMap"));

/* ─── Types ─── */
interface StarRecord {
  ra: number; dec: number; mag: number;
  spect: string | null; constellation: string | null;
  properName: string | null;
}

/* ─── Location presets ─── */
const LOCATIONS = [
  { label: "Riyadh, Saudi Arabia", lat: 24.77, lng: 46.74 },
  { label: "Jeddah, Saudi Arabia", lat: 21.54, lng: 39.17 },
  { label: "Mecca, Saudi Arabia", lat: 21.39, lng: 39.86 },
  { label: "Dubai, UAE", lat: 25.20, lng: 55.27 },
  { label: "New York, USA", lat: 40.71, lng: -74.01 },
  { label: "Paris, France", lat: 48.86, lng: 2.35 },
  { label: "London, UK", lat: 51.51, lng: -0.13 },
  { label: "Tokyo, Japan", lat: 35.68, lng: 139.69 },
  { label: "Sydney, Australia", lat: -33.87, lng: 151.21 },
  { label: "Cairo, Egypt", lat: 30.04, lng: 31.24 },
  { label: "Istanbul, Turkey", lat: 41.01, lng: 28.98 },
  { label: "Rome, Italy", lat: 41.90, lng: 12.50 },
  { label: "Los Angeles, USA", lat: 34.05, lng: -118.24 },
  { label: "Berlin, Germany", lat: 52.52, lng: 13.41 },
  { label: "Mumbai, India", lat: 19.08, lng: 72.88 },
];

const DESIGNS: { value: MapDesign; label: string; desc: string; colors: string[] }[] = [
  { value: "midnight", label: "Midnight", desc: "Deep dark sky with icy blue accents", colors: ["#0c0c1e", "#8aa8e0", "#c8d0e8"] },
  { value: "navy", label: "Ocean Navy", desc: "Rich navy with cool blue tones", colors: ["#081428", "#5a8ec0", "#b0c4e8"] },
  { value: "warm", label: "Golden Night", desc: "Warm ochre tones with golden accents", colors: ["#12100e", "#c8a870", "#e0d0b0"] },
];

const inputCls =
  "w-full bg-[#0d0d24] border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400/50 focus:ring-1 focus:ring-yellow-400/20 transition-all";
const labelCls = "block text-sm font-medium text-gray-300 mb-1.5";

/* ================================================================ */
export default function StarMapPage() {
  /* ─── State ─── */
  const [stars, setStars] = useState<StarRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, dir, lang } = useI18n();
  const isAr = lang === "ar";

  // Customization state
  const [date, setDate] = useState(() => {
    const now = new Date();
    return now.toISOString().slice(0, 10);
  });
  const [time, setTime] = useState("22:00");
  const [locationIdx, setLocationIdx] = useState(0);
  const [customLat, setCustomLat] = useState<string>("");
  const [customLng, setCustomLng] = useState<string>("");
  const [useCustomLocation, setUseCustomLocation] = useState(false);
  const [topText, setTopText] = useState("");
  const [bottomText, setBottomText] = useState("");
  const [locationLabel, setLocationLabel] = useState(LOCATIONS[0].label);
  const [design, setDesign] = useState<MapDesign>("midnight");

  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const lat = useCustomLocation ? (parseFloat(customLat) || 24.77) : LOCATIONS[locationIdx].lat;
  const lng = useCustomLocation ? (parseFloat(customLng) || 46.74) : LOCATIONS[locationIdx].lng;

  /* ─── Fetch stars ─── */
  useEffect(() => {
    setLoading(true);
    fetch("/api/stars?mode=sky&minMag=0&maxMag=6.5")
      .then(r => r.json())
      .then(data => {
        setStars(data.stars || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  /* ─── Location change ─── */
  useEffect(() => {
    if (!useCustomLocation) {
      setLocationLabel(LOCATIONS[locationIdx].label);
    }
  }, [locationIdx, useCustomLocation]);

  /* ─── Download ─── */
  const handleDownload = () => {
    // Re-render at high resolution for download
    const exportSize = 2400;
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = exportSize;
    exportCanvas.height = exportSize;
    // We'll trigger a re-render by finding the existing canvas
    const existingCanvas = canvasContainerRef.current?.querySelector("canvas");
    if (!existingCanvas) return;

    const exportCtx = exportCanvas.getContext("2d");
    if (!exportCtx) return;
    exportCtx.drawImage(existingCanvas, 0, 0, exportSize, exportSize);

    const link = document.createElement("a");
    link.download = `star-map-${date}.png`;
    link.href = exportCanvas.toDataURL("image/png", 1.0);
    link.click();
  };

  const handleReset = () => {
    setDate(new Date().toISOString().slice(0, 10));
    setTime("22:00");
    setLocationIdx(0);
    setUseCustomLocation(false);
    setCustomLat("");
    setCustomLng("");
    setTopText("");
    setBottomText("");
    setLocationLabel(LOCATIONS[0].label);
    setDesign("midnight");
  };

  return (
    <div className="relative min-h-screen bg-[#060612]" dir={dir}>
      <StarField />
      <Navbar />

      {/* Hero */}
      <section className="relative pt-28 pb-12 text-center overflow-hidden">
        {/* Subtle background image */}
        <div className="absolute inset-0 pointer-events-none">
          <img src="/media/hero-image.png" alt="" className="w-full h-full object-cover opacity-10" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#060612]/60 via-[#060612]/80 to-[#060612]" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10"
        >
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-yellow-400" />
            <span className="text-yellow-400/80 text-sm font-medium uppercase tracking-widest">
              {t("sm.badge")}
            </span>
            <Sparkles className="w-5 h-5 text-yellow-400" />
          </div>
          <h1 className={`text-4xl md:text-6xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent ${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-[family-name:var(--font-playfair)]'}`}>
            {t("sm.title")}
          </h1>
          <p className="mt-4 text-gray-400 max-w-2xl mx-auto text-lg">
            {t("sm.subtitle")}
          </p>
        </motion.div>
      </section>

      {/* Main content: sidebar + preview */}
      <section className="relative max-w-7xl mx-auto px-4 pb-24">
        <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-8">
          {/* ─── Sidebar controls ─── */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="space-y-6"
          >
            {/* Date & Time */}
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-5 border border-white/10">
              <div className="flex items-center gap-2 mb-4">
                <CalendarDays className="w-5 h-5 text-yellow-400" />
                <h3 className="text-white font-semibold">{t("sm.dateTime")}</h3>
              </div>
              <div className="space-y-3">
                <div>
                  <label className={labelCls}>{t("sm.date")}</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t("sm.time")}</label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className={inputCls + " pl-10"}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Location */}
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-5 border border-white/10">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-5 h-5 text-yellow-400" />
                <h3 className="text-white font-semibold">{t("sm.location")}</h3>
              </div>

              <div className="flex gap-2 mb-3">
                <button
                  onClick={() => setUseCustomLocation(false)}
                  className={`flex-1 text-sm py-2 rounded-lg border transition-all ${
                    !useCustomLocation
                      ? "bg-yellow-400/10 border-yellow-400/40 text-yellow-400"
                      : "border-white/10 text-gray-400 hover:border-white/20"
                  }`}
                >
                  {t("sm.preset")}
                </button>
                <button
                  onClick={() => setUseCustomLocation(true)}
                  className={`flex-1 text-sm py-2 rounded-lg border transition-all ${
                    useCustomLocation
                      ? "bg-yellow-400/10 border-yellow-400/40 text-yellow-400"
                      : "border-white/10 text-gray-400 hover:border-white/20"
                  }`}
                >
                  {t("sm.custom")}
                </button>
              </div>

              {!useCustomLocation ? (
                <div className="relative">
                  <select
                    value={locationIdx}
                    onChange={(e) => setLocationIdx(parseInt(e.target.value))}
                    className={inputCls + " appearance-none pr-10"}
                  >
                    {LOCATIONS.map((loc, i) => (
                      <option key={i} value={i} className="bg-[#0d0d24]">
                        {loc.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>{t("sm.latitude")}</label>
                      <input
                        type="number"
                        step="0.01"
                        value={customLat}
                        onChange={(e) => setCustomLat(e.target.value)}
                        placeholder="24.77"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>{t("sm.longitude")}</label>
                      <input
                        type="number"
                        step="0.01"
                        value={customLng}
                        onChange={(e) => setCustomLng(e.target.value)}
                        placeholder="46.74"
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>{t("sm.locationName")}</label>
                    <input
                      type="text"
                      value={locationLabel}
                      onChange={(e) => setLocationLabel(e.target.value)}
                      placeholder={t("sm.locationPlaceholder")}
                      className={inputCls}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Personalization */}
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-5 border border-white/10">
              <div className="flex items-center gap-2 mb-4">
                <Type className="w-5 h-5 text-yellow-400" />
                <h3 className="text-white font-semibold">{t("sm.personalization")}</h3>
              </div>
              <div className="space-y-3">
                <div>
                  <label className={labelCls}>{t("sm.topText")}</label>
                  <input
                    type="text"
                    value={topText}
                    onChange={(e) => setTopText(e.target.value)}
                    placeholder={t("sm.topPlaceholder")}
                    maxLength={40}
                    className={inputCls}
                  />
                  <p className="text-xs text-gray-500 mt-1">{topText.length}/40 {t("sm.characters")}</p>
                </div>
                <div>
                  <label className={labelCls}>{t("sm.bottomText")}</label>
                  <input
                    type="text"
                    value={bottomText}
                    onChange={(e) => setBottomText(e.target.value)}
                    placeholder={t("sm.bottomPlaceholder")}
                    maxLength={50}
                    className={inputCls}
                  />
                  <p className="text-xs text-gray-500 mt-1">{bottomText.length}/50 {t("sm.characters")}</p>
                </div>
              </div>
            </div>

            {/* Design */}
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-5 border border-white/10">
              <div className="flex items-center gap-2 mb-4">
                <Paintbrush className="w-5 h-5 text-yellow-400" />
                <h3 className="text-white font-semibold">{t("sm.design")}</h3>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {DESIGNS.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => setDesign(d.value)}
                    className={`group relative rounded-xl p-3 border-2 transition-all ${
                      design === d.value
                        ? "border-yellow-400 bg-yellow-400/5"
                        : "border-white/10 hover:border-white/25"
                    }`}
                  >
                    {/* Color preview */}
                    <div className="flex gap-1 mb-2 justify-center">
                      {d.colors.map((c, i) => (
                        <div
                          key={i}
                          className="w-4 h-4 rounded-full border border-white/10"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <p className={`text-xs font-medium ${
                      design === d.value ? "text-yellow-400" : "text-gray-400"
                    }`}>{d.label}</p>
                    {design === d.value && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
                        <svg className="w-2.5 h-2.5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleDownload}
                disabled={loading || stars.length === 0}
                className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold py-3 rounded-xl hover:shadow-[0_0_30px_rgba(251,191,36,0.3)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-5 h-5" />
                {t("sm.download")}
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-3 border border-white/20 rounded-xl text-gray-400 hover:text-white hover:border-white/40 transition-all"
                title="Reset to defaults"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>
          </motion.div>

          {/* ─── Preview ─── */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col items-center"
          >
            <div
              ref={canvasContainerRef}
              className="relative bg-black/30 rounded-2xl p-6 border border-white/10 backdrop-blur-sm"
            >
              {loading ? (
                <div className="w-[600px] h-[600px] max-w-full aspect-square flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-12 h-12 border-2 border-yellow-400/30 border-t-yellow-400 rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-400">{t("sm.loading")}</p>
                  </div>
                </div>
              ) : stars.length === 0 ? (
                <div className="w-[600px] h-[600px] max-w-full aspect-square flex items-center justify-center">
                  <p className="text-gray-400">{t("sm.noData")}</p>
                </div>
              ) : (
                <Suspense fallback={
                  <div className="w-[600px] h-[600px] max-w-full aspect-square flex items-center justify-center">
                    <div className="w-12 h-12 border-2 border-yellow-400/30 border-t-yellow-400 rounded-full animate-spin" />
                  </div>
                }>
                  <CircularStarMap
                    stars={stars}
                    lat={lat}
                    lng={lng}
                    date={date}
                    time={time}
                    topText={topText}
                    bottomText={bottomText}
                    locationLabel={locationLabel}
                    design={design}
                    size={600}
                  />
                </Suspense>
              )}
            </div>

            {/* Info below the preview */}
            <div className="mt-6 text-center max-w-md">
              <p className="text-gray-500 text-sm">
                {t("sm.mapInfo")}{" "}
                <span className="text-gray-300">{locationLabel || t("sm.mapInfoLocation")}</span>{" "}{t("sm.mapInfoOn")}{" "}
                <span className="text-gray-300">{date || t("sm.mapInfoDate")}</span>.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative max-w-5xl mx-auto px-4 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: "🌌",
              title: t("sm.feat1.title"),
              desc: t("sm.feat1.desc"),
            },
            {
              icon: "🎨",
              title: t("sm.feat2.title"),
              desc: t("sm.feat2.desc"),
            },
            {
              icon: "🖨️",
              title: t("sm.feat3.title"),
              desc: t("sm.feat3.desc"),
            },
          ].map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10 text-center"
            >
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="text-white font-semibold mb-2">{f.title}</h3>
              <p className="text-gray-400 text-sm">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}
