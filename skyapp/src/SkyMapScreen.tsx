import React, { useRef, useState, useMemo, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  PanResponder,
  Modal,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { STARS, Star, spectColor } from "./data/stars";
import { DEEP_SKY_OBJECTS, DeepSkyObject } from "./data/galaxies";
import { CONSTELLATION_LINES, CONSTELLATION_LABELS } from "./data/constellations";

const { width: W, height: H } = Dimensions.get("window");

// ── Coordinate helpers ──
function raToX(ra: number, centerRa: number, zoom: number): number {
  let diff = ra - centerRa;
  if (diff > 12) diff -= 24;
  if (diff < -12) diff += 24;
  return W / 2 + diff * (W / 6) * zoom; // 6h = screen width at zoom 1
}

function decToY(dec: number, centerDec: number, zoom: number): number {
  return H / 2 - (dec - centerDec) * (H / 90) * zoom; // 90° = half screen height at zoom 1
}

function magToRadius(mag: number, zoom: number): number {
  const base = Math.max(1, 8 - mag * 1.5);
  return base * Math.min(zoom * 0.5 + 0.5, 2);
}

// ── Format coordinates ──
function raToHMS(ra: number): string {
  const h = Math.floor(ra);
  const m = Math.floor((ra - h) * 60);
  const s = Math.round(((ra - h) * 60 - m) * 60);
  return `${h}h ${m}m ${s}s`;
}

function decToDMS(dec: number): string {
  const sign = dec >= 0 ? "+" : "−";
  const abs = Math.abs(dec);
  const d = Math.floor(abs);
  const m = Math.floor((abs - d) * 60);
  const s = Math.round(((abs - d) * 60 - m) * 60);
  return `${sign}${d}° ${m}′ ${s}″`;
}

// ── Milky Way band (RA, Dec center points) ──
const MILKY_WAY: { ra: number; dec: number }[] = [
  { ra: 18.5, dec: -28 }, { ra: 19, dec: -18 }, { ra: 19.5, dec: -10 },
  { ra: 20, dec: -5 }, { ra: 20.5, dec: 5 }, { ra: 21, dec: 15 },
  { ra: 21.5, dec: 30 }, { ra: 22, dec: 45 }, { ra: 22.5, dec: 55 },
  { ra: 23, dec: 60 }, { ra: 0, dec: 55 }, { ra: 1, dec: 45 },
  { ra: 2, dec: 40 }, { ra: 3, dec: 38 }, { ra: 5, dec: 30 },
  { ra: 6, dec: 10 }, { ra: 6.5, dec: 0 }, { ra: 7, dec: -15 },
  { ra: 8, dec: -35 }, { ra: 10, dec: -55 }, { ra: 12, dec: -63 },
  { ra: 14, dec: -58 }, { ra: 16, dec: -42 }, { ra: 17, dec: -35 },
  { ra: 18, dec: -30 },
];

// Generate faint background stars
function generateFaintStars(count: number): { ra: number; dec: number; mag: number; spect: string }[] {
  const result = [];
  for (let i = 0; i < count; i++) {
    const seed = Math.sin(i * 7.3 + 1) * 10000;
    const r1 = seed - Math.floor(seed);
    const seed2 = Math.sin(i * 11.1 + 2) * 10000;
    const r2 = seed2 - Math.floor(seed2);
    const seed3 = Math.sin(i * 13.7 + 3) * 10000;
    const r3 = seed3 - Math.floor(seed3);
    result.push({
      ra: r1 * 24,
      dec: -90 + r2 * 180,
      mag: 3.5 + r3 * 3,
      spect: ["A", "F", "G", "K", "M"][Math.floor(r3 * 5)],
    });
  }
  return result;
}

const FAINT_STARS = generateFaintStars(500);

type SelectedItem = { type: "star"; data: Star } | { type: "dso"; data: DeepSkyObject } | null;

type Props = {
  navigation?: NativeStackNavigationProp<RootStackParamList, "SkyMap">;
  route?: RouteProp<RootStackParamList, "SkyMap">;
};

export default function SkyMapScreen({ navigation, route }: Props = {}) {
  const focusRA = route?.params?.focusRA;
  const focusDec = route?.params?.focusDec;
  const focusStarName = route?.params?.starName;

  const [centerRa, setCenterRa] = useState(focusRA ?? 5.6);
  const [centerDec, setCenterDec] = useState(focusDec ?? 0);
  const [zoom, setZoom] = useState(focusRA != null ? 2.5 : 1.0);
  const [selected, setSelected] = useState<SelectedItem>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [showConstellations, setShowConstellations] = useState(true);
  const [showDSO, setShowDSO] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  const lastPan = useRef({ x: 0, y: 0 });
  const lastDist = useRef(0);
  const panStartCenter = useRef({ ra: 5.6, dec: 0 });

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
    onPanResponderGrant: (evt) => {
      const touches = evt.nativeEvent.touches;
      if (touches.length === 2) {
        const dx = touches[1].pageX - touches[0].pageX;
        const dy = touches[1].pageY - touches[0].pageY;
        lastDist.current = Math.sqrt(dx * dx + dy * dy);
      }
      panStartCenter.current = { ra: centerRa, dec: centerDec };
      lastPan.current = { x: 0, y: 0 };
    },
    onPanResponderMove: (evt, gestureState) => {
      const touches = evt.nativeEvent.touches;

      // Pinch to zoom
      if (touches.length === 2) {
        const dx = touches[1].pageX - touches[0].pageX;
        const dy = touches[1].pageY - touches[0].pageY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (lastDist.current > 0) {
          const scale = dist / lastDist.current;
          setZoom(z => Math.max(0.3, Math.min(8, z * scale)));
        }
        lastDist.current = dist;
        return;
      }

      // Pan
      const dx = gestureState.dx - lastPan.current.x;
      const dy = gestureState.dy - lastPan.current.y;
      lastPan.current = { x: gestureState.dx, y: gestureState.dy };

      setCenterRa(prev => {
        let next = prev - dx / ((W / 6) * zoom);
        if (next < 0) next += 24;
        if (next >= 24) next -= 24;
        return next;
      });
      setCenterDec(prev => Math.max(-90, Math.min(90, prev + dy / ((H / 90) * zoom))));
    },
    onPanResponderRelease: () => {
      lastDist.current = 0;
    },
  }), [centerRa, centerDec, zoom]);

  // ── Handle tap on star ──
  const handleTap = useCallback((x: number, y: number) => {
    const tapRadius = 30;

    // Check stars
    for (const star of STARS) {
      const sx = raToX(star.ra, centerRa, zoom);
      const sy = decToY(star.dec, centerDec, zoom);
      const dist = Math.sqrt((x - sx) ** 2 + (y - sy) ** 2);
      if (dist < tapRadius) {
        setSelected({ type: "star", data: star });
        return;
      }
    }

    // Check DSOs
    if (showDSO) {
      for (const dso of DEEP_SKY_OBJECTS) {
        const sx = raToX(dso.ra, centerRa, zoom);
        const sy = decToY(dso.dec, centerDec, zoom);
        const dist = Math.sqrt((x - sx) ** 2 + (y - sy) ** 2);
        if (dist < tapRadius) {
          setSelected({ type: "dso", data: dso });
          return;
        }
      }
    }
  }, [centerRa, centerDec, zoom, showDSO]);

  // ── DSO type color ──
  const dsoColor = (type: string) => {
    switch (type) {
      case "galaxy": return "rgba(180,160,255,0.7)";
      case "nebula": return "rgba(255,120,120,0.6)";
      case "cluster": return "rgba(255,230,150,0.6)";
      case "planetary": return "rgba(100,220,255,0.6)";
      default: return "rgba(200,200,200,0.5)";
    }
  };

  const dsoIcon = (type: string) => {
    switch (type) {
      case "galaxy": return "🌌";
      case "nebula": return "☁️";
      case "cluster": return "✦";
      case "planetary": return "◎";
      default: return "◇";
    }
  };

  return (
    <View style={styles.container}>
      {/* Sky gradient background */}
      <LinearGradient
        colors={["#010209", "#030612", "#040818", "#030612", "#02040c", "#060a14"]}
        locations={[0, 0.1, 0.25, 0.5, 0.75, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Star Map rendered with pure Views */}
      <View
        style={StyleSheet.absoluteFill}
        {...panResponder.panHandlers}
        onTouchEnd={(e) => {
          if (e.nativeEvent.touches.length === 0) {
            const { locationX, locationY } = e.nativeEvent;
            handleTap(locationX, locationY);
          }
        }}
      >
        {/* ── Milky Way band (soft glow blobs) ── */}
        {MILKY_WAY.map((pt, i) => {
          const x = raToX(pt.ra, centerRa, zoom);
          const y = decToY(pt.dec, centerDec, zoom);
          if (x < -200 || x > W + 200 || y < -200 || y > H + 200) return null;
          const r = 60 * zoom;
          return (
            <View
              key={`mw-${i}`}
              style={{
                position: "absolute",
                left: x - r,
                top: y - r * 0.5,
                width: r * 2,
                height: r,
                borderRadius: r,
                backgroundColor: "rgba(140,150,200,0.04)",
              }}
            />
          );
        })}

        {/* ── RA grid lines ── */}
        {showGrid && Array.from({ length: 24 }, (_, i) => {
          const x = raToX(i, centerRa, zoom);
          if (x < -50 || x > W + 50) return null;
          return (
            <React.Fragment key={`ra-${i}`}>
              <View
                style={{
                  position: "absolute",
                  left: x,
                  top: 0,
                  width: 0.5,
                  height: H,
                  backgroundColor: "rgba(100,130,200,0.08)",
                }}
              />
              <Text
                style={{
                  position: "absolute",
                  left: x + 3,
                  top: 4,
                  color: "rgba(100,130,200,0.25)",
                  fontSize: 9,
                  fontFamily: "SpaceMono",
                }}
              >
                {i}h
              </Text>
            </React.Fragment>
          );
        })}

        {/* ── Dec grid lines ── */}
        {showGrid && Array.from({ length: 13 }, (_, i) => {
          const dec = -90 + i * 15;
          const y = decToY(dec, centerDec, zoom);
          if (y < -20 || y > H + 20) return null;
          return (
            <React.Fragment key={`dec-${i}`}>
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  top: y,
                  width: W,
                  height: 0.5,
                  backgroundColor: "rgba(100,130,200,0.08)",
                }}
              />
              <Text
                style={{
                  position: "absolute",
                  left: 4,
                  top: y - 14,
                  color: "rgba(100,130,200,0.25)",
                  fontSize: 9,
                  fontFamily: "SpaceMono",
                }}
              >
                {dec > 0 ? `+${dec}°` : `${dec}°`}
              </Text>
            </React.Fragment>
          );
        })}

        {/* ── Constellation lines (rendered as thin rotated views) ── */}
        {showConstellations && CONSTELLATION_LINES.map(([id1, id2], i) => {
          const s1 = STARS.find(s => s.id === id1);
          const s2 = STARS.find(s => s.id === id2);
          if (!s1 || !s2) return null;
          const x1 = raToX(s1.ra, centerRa, zoom);
          const y1 = decToY(s1.dec, centerDec, zoom);
          const x2 = raToX(s2.ra, centerRa, zoom);
          const y2 = decToY(s2.dec, centerDec, zoom);
          if ((x1 < -50 && x2 < -50) || (x1 > W + 50 && x2 > W + 50)) return null;
          if ((y1 < -50 && y2 < -50) || (y1 > H + 50 && y2 > H + 50)) return null;
          if (Math.abs(x1 - x2) > W * 0.7) return null;
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.sqrt(dx * dx + dy * dy);
          const angle = Math.atan2(dy, dx) * (180 / Math.PI);
          const cx = (x1 + x2) / 2;
          const cy = (y1 + y2) / 2;
          return (
            <View
              key={`cl-${i}`}
              style={{
                position: "absolute",
                left: cx - len / 2,
                top: cy - 0.4,
                width: len,
                height: 0.8,
                backgroundColor: "rgba(100,150,255,0.15)",
                transform: [{ rotate: `${angle}deg` }],
              }}
            />
          );
        })}

        {/* ── Constellation labels ── */}
        {showConstellations && CONSTELLATION_LABELS.map((c, i) => {
          const x = raToX(c.ra, centerRa, zoom);
          const y = decToY(c.dec, centerDec, zoom);
          if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return null;
          return (
            <Text
              key={`cn-${i}`}
              style={{
                position: "absolute",
                left: x - 40,
                top: y - 8,
                width: 80,
                textAlign: "center",
                color: "rgba(130,160,220,0.25)",
                fontSize: 11 * Math.min(zoom, 2),
                fontFamily: "Playfair-Italic",
              }}
            >
              {c.name}
            </Text>
          );
        })}

        {/* ── Faint background stars ── */}
        {FAINT_STARS.map((s, i) => {
          const x = raToX(s.ra, centerRa, zoom);
          const y = decToY(s.dec, centerDec, zoom);
          if (x < -5 || x > W + 5 || y < -5 || y > H + 5) return null;
          const r = Math.max(0.3, (6 - s.mag) * 0.3) * Math.min(zoom * 0.5, 1.5);
          const rad = Math.max(0.5, r);
          return (
            <View
              key={`fs-${i}`}
              style={{
                position: "absolute",
                left: x - rad,
                top: y - rad,
                width: rad * 2,
                height: rad * 2,
                borderRadius: rad,
                backgroundColor: spectColor(s.spect),
                opacity: Math.max(0.1, (6 - s.mag) / 6),
              }}
            />
          );
        })}

        {/* ── Deep sky objects ── */}
        {showDSO && DEEP_SKY_OBJECTS.map((dso) => {
          const x = raToX(dso.ra, centerRa, zoom);
          const y = decToY(dso.dec, centerDec, zoom);
          if (x < -30 || x > W + 30 || y < -30 || y > H + 30) return null;
          const size = Math.max(4, Math.min(25, dso.size / 10 * zoom));
          const color = dsoColor(dso.type);
          return (
            <React.Fragment key={`dso-${dso.id}`}>
              {dso.type === "galaxy" ? (
                <View
                  style={{
                    position: "absolute",
                    left: x - size * 1.5,
                    top: y - size * 0.6,
                    width: size * 3,
                    height: size * 1.2,
                    borderRadius: size,
                    backgroundColor: color,
                    opacity: 0.5,
                  }}
                />
              ) : dso.type === "nebula" ? (
                <View
                  style={{
                    position: "absolute",
                    left: x - size,
                    top: y - size * 0.8,
                    width: size * 2,
                    height: size * 1.6,
                    borderRadius: size,
                    backgroundColor: color,
                    opacity: 0.4,
                  }}
                />
              ) : (
                <View
                  style={{
                    position: "absolute",
                    left: x - size * 0.7,
                    top: y - size * 0.7,
                    width: size * 1.4,
                    height: size * 1.4,
                    borderRadius: size * 0.7,
                    borderWidth: 0.8,
                    borderColor: color,
                    borderStyle: "dashed",
                    opacity: 0.5,
                  }}
                />
              )}
              {zoom >= 1.2 && (
                <Text
                  style={{
                    position: "absolute",
                    left: x - 30,
                    top: y + size + 2,
                    width: 60,
                    textAlign: "center",
                    color: color,
                    fontSize: 8 * Math.min(zoom, 2),
                    fontFamily: "SpaceMono",
                    opacity: 0.7,
                  }}
                >
                  {dso.name}
                </Text>
              )}
            </React.Fragment>
          );
        })}

        {/* ── Bright stars ── */}
        {STARS.map((star) => {
          const x = raToX(star.ra, centerRa, zoom);
          const y = decToY(star.dec, centerDec, zoom);
          if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return null;
          const r = magToRadius(star.mag, zoom);
          const color = spectColor(star.spect);
          return (
            <React.Fragment key={`s-${star.id}`}>
              {/* Glow for bright stars */}
              {star.mag < 1.5 && (
                <View
                  style={{
                    position: "absolute",
                    left: x - r * 3,
                    top: y - r * 3,
                    width: r * 6,
                    height: r * 6,
                    borderRadius: r * 3,
                    backgroundColor: color,
                    opacity: 0.08,
                  }}
                />
              )}
              {star.mag < 0.5 && (
                <View
                  style={{
                    position: "absolute",
                    left: x - r * 5,
                    top: y - r * 5,
                    width: r * 10,
                    height: r * 10,
                    borderRadius: r * 5,
                    backgroundColor: color,
                    opacity: 0.04,
                  }}
                />
              )}
              {/* Star dot */}
              <View
                style={{
                  position: "absolute",
                  left: x - r,
                  top: y - r,
                  width: r * 2,
                  height: r * 2,
                  borderRadius: r,
                  backgroundColor: color,
                  opacity: Math.min(1, (6 - star.mag) / 5),
                }}
              />
              {/* Label */}
              {showLabels && zoom >= 0.8 && star.mag < (zoom > 2 ? 3.5 : 2.5) && (
                <Text
                  style={{
                    position: "absolute",
                    left: x + r + 4,
                    top: y - 6,
                    color: "rgba(255,255,255,0.6)",
                    fontSize: Math.min(11, 9 * zoom),
                    fontFamily: "Playfair-Regular",
                  }}
                >
                  {star.name}
                </Text>
              )}
            </React.Fragment>
          );
        })}
      </View>

      {/* ── Top HUD ── */}
      <View style={styles.hud} pointerEvents="none">
        <Text style={styles.hudTitle}>{focusStarName ? `Finding: ${focusStarName}` : "Star4you Sky"}</Text>
        <Text style={styles.hudCoord}>
          RA {raToHMS(centerRa)}  ·  Dec {decToDMS(centerDec)}  ·  ×{zoom.toFixed(1)}
        </Text>
      </View>

      {/* ── Back button ── */}
      {navigation && (
        <TouchableOpacity style={{ position: "absolute", top: 50, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", zIndex: 10 }} onPress={() => navigation.goBack()}>
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "300" }}>←</Text>
        </TouchableOpacity>
      )}

      {/* ── Controls ── */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.ctrlBtn, showGrid && styles.ctrlActive]}
          onPress={() => setShowGrid(g => !g)}
        >
          <Text style={styles.ctrlText}>Grid</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.ctrlBtn, showConstellations && styles.ctrlActive]}
          onPress={() => setShowConstellations(c => !c)}
        >
          <Text style={styles.ctrlText}>Lines</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.ctrlBtn, showDSO && styles.ctrlActive]}
          onPress={() => setShowDSO(d => !d)}
        >
          <Text style={styles.ctrlText}>DSO</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.ctrlBtn, showLabels && styles.ctrlActive]}
          onPress={() => setShowLabels(l => !l)}
        >
          <Text style={styles.ctrlText}>Names</Text>
        </TouchableOpacity>
      </View>

      {/* ── Zoom buttons ── */}
      <View style={styles.zoomBtns}>
        <TouchableOpacity style={styles.zoomBtn} onPress={() => setZoom(z => Math.min(8, z * 1.4))}>
          <Text style={styles.zoomText}>＋</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.zoomBtn} onPress={() => setZoom(z => Math.max(0.3, z / 1.4))}>
          <Text style={styles.zoomText}>−</Text>
        </TouchableOpacity>
      </View>

      {/* ── Quick navigation ── */}
      <View style={styles.quickNav}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
          {[
            { label: "Orion", ra: 5.6, dec: 0 },
            { label: "Scorpius", ra: 16.8, dec: -26 },
            { label: "Big Dipper", ra: 12, dec: 58 },
            { label: "Summer △", ra: 19.7, dec: 30 },
            { label: "Polaris", ra: 2.5, dec: 89 },
            { label: "M31", ra: 0.7, dec: 41 },
            { label: "Pleiades", ra: 3.8, dec: 24 },
            { label: "Sagittarius", ra: 18.5, dec: -28 },
            { label: "S. Cross", ra: 12.5, dec: -62 },
          ].map((nav) => (
            <TouchableOpacity
              key={nav.label}
              style={styles.navBtn}
              onPress={() => { setCenterRa(nav.ra); setCenterDec(nav.dec); }}
            >
              <Text style={styles.navText}>{nav.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── Info Modal ── */}
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setSelected(null)} />
          <View style={styles.modalCard}>
            <LinearGradient
              colors={["#0d1030", "#0a0a2e", "#05050f"]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
            />
            {selected?.type === "star" && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <View style={[styles.starDot, { backgroundColor: spectColor(selected.data.spect), width: 20 + (2 - selected.data.mag) * 4, height: 20 + (2 - selected.data.mag) * 4, borderRadius: 20, shadowColor: spectColor(selected.data.spect), shadowRadius: 15, shadowOpacity: 0.8 }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalName}>{selected.data.name}</Text>
                    <Text style={styles.modalBayer}>{selected.data.bayer} · {selected.data.constellation}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelected(null)} style={styles.closeBtn}>
                    <Text style={styles.closeText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.modalDesc}>{selected.data.description}</Text>

                <View style={styles.infoGrid}>
                  <InfoRow label="Right Ascension" value={raToHMS(selected.data.ra)} />
                  <InfoRow label="Declination" value={decToDMS(selected.data.dec)} />
                  <InfoRow label="Magnitude" value={selected.data.mag.toFixed(2)} />
                  <InfoRow label="Absolute Mag." value={selected.data.absMag.toFixed(2)} />
                  <InfoRow label="Distance" value={`${selected.data.dist} ly`} />
                  <InfoRow label="Spectral Type" value={selected.data.spect} />
                  <InfoRow label="Luminosity" value={`${selected.data.luminosity.toLocaleString()}× Sun`} />
                  <InfoRow label="Constellation" value={`${selected.data.constellation} (${selected.data.conAbbr})`} />
                </View>
              </ScrollView>
            )}
            {selected?.type === "dso" && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <Text style={{ fontSize: 32, marginRight: 12 }}>{dsoIcon(selected.data.type)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalName}>{selected.data.commonName}</Text>
                    <Text style={styles.modalBayer}>{selected.data.name} · {selected.data.constellation}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelected(null)} style={styles.closeBtn}>
                    <Text style={styles.closeText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <View style={[styles.typeBadge, { backgroundColor: dsoColor(selected.data.type) }]}>
                  <Text style={styles.typeBadgeText}>
                    {selected.data.type.toUpperCase()}
                  </Text>
                </View>

                <Text style={styles.modalDesc}>{selected.data.description}</Text>

                <View style={styles.infoGrid}>
                  <InfoRow label="Right Ascension" value={raToHMS(selected.data.ra)} />
                  <InfoRow label="Declination" value={decToDMS(selected.data.dec)} />
                  <InfoRow label="Magnitude" value={selected.data.mag.toFixed(1)} />
                  <InfoRow label="Angular Size" value={`${selected.data.size}′`} />
                  <InfoRow label="Distance" value={selected.data.dist} />
                  <InfoRow label="Constellation" value={selected.data.constellation} />
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Info row component ──
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#010209" },

  // HUD
  hud: {
    position: "absolute", top: 50, left: 0, right: 0,
    alignItems: "center",
  },
  hudTitle: {
    fontFamily: "Playfair-Bold",
    color: "#FFD700",
    fontSize: 22,
    letterSpacing: 2,
    textShadowColor: "rgba(255,215,0,0.4)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  hudCoord: {
    fontFamily: "SpaceMono",
    color: "rgba(200,210,255,0.5)",
    fontSize: 10,
    marginTop: 4,
    letterSpacing: 1,
  },

  // Controls
  controls: {
    position: "absolute", bottom: 90, left: 0, right: 0,
    flexDirection: "row", justifyContent: "center", gap: 8,
  },
  ctrlBtn: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  ctrlActive: {
    borderColor: "rgba(255,215,0,0.4)",
    backgroundColor: "rgba(255,215,0,0.1)",
  },
  ctrlText: { fontFamily: "SpaceMono", color: "#ccc", fontSize: 11 },

  // Zoom
  zoomBtns: {
    position: "absolute", right: 16, bottom: 150, gap: 8,
  },
  zoomBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  zoomText: { color: "#FFD700", fontSize: 22, fontWeight: "bold" },

  // Quick nav
  quickNav: {
    position: "absolute", bottom: 35, left: 0, right: 0,
  },
  navBtn: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 16, backgroundColor: "rgba(255,215,0,0.08)",
    borderWidth: 1, borderColor: "rgba(255,215,0,0.15)",
  },
  navText: { fontFamily: "Playfair-SemiBold", color: "#FFD700", fontSize: 12 },

  // Modal
  modalOverlay: {
    flex: 1, justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  modalCard: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingBottom: 40,
    maxHeight: H * 0.7,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row", alignItems: "center",
    marginBottom: 16, gap: 12,
  },
  modalName: {
    fontFamily: "Playfair-Bold",
    color: "#FFD700",
    fontSize: 24,
    letterSpacing: 1,
  },
  modalBayer: {
    fontFamily: "SpaceMono",
    color: "rgba(200,210,255,0.5)",
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center", justifyContent: "center",
  },
  closeText: { color: "#fff", fontSize: 16 },

  starDot: {
    shadowOffset: { width: 0, height: 0 },
  },

  typeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: 12, marginBottom: 12,
  },
  typeBadgeText: {
    fontFamily: "SpaceMono", color: "#fff",
    fontSize: 10, letterSpacing: 2,
  },

  modalDesc: {
    fontFamily: "Playfair-Regular",
    color: "rgba(255,255,255,0.75)",
    fontSize: 14, lineHeight: 22,
    marginBottom: 20,
  },

  infoGrid: {
    borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)",
    paddingTop: 16,
  },
  infoRow: {
    flexDirection: "row", justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)",
  },
  infoLabel: { fontFamily: "SpaceMono", color: "rgba(200,210,255,0.4)", fontSize: 11 },
  infoValue: { fontFamily: "SpaceMono", color: "#fff", fontSize: 12, textAlign: "right" },
});
