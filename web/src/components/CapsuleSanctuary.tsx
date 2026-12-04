"use client";

import { useRef, useMemo, useEffect, useState, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Float,
  Stars,
  Text,
} from "@react-three/drei";
import {
  EffectComposer,
  Bloom,
  Vignette,
  ToneMapping,
} from "@react-three/postprocessing";
import * as THREE from "three";
import gsap from "gsap";
import { motion } from "framer-motion";

/* ─── Types ───────────────────────────────────────────────────── */
interface CapsuleData {
  id: string;
  title: string;
  recipientName: string;
  opensAt: string; // ISO date
  slug: string;
  isNew?: boolean;
}

interface SanctuaryProps {
  capsules: CapsuleData[];
  newCapsuleSlug: string;
  onViewCapsules: () => void;
}

/* ─── Helpers ─────────────────────────────────────────────────── */
function formatCountdown(target: Date) {
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) return "Ouverte";
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return `${d}j ${h}h ${m}m ${s}s`;
}

/* ─── Golden Portal ───────────────────────────────────────────── */
function GoldenPortal({ onComplete }: { onComplete: () => void }) {
  const portalRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const [opacity, setOpacity] = useState(1);

  useEffect(() => {
    const tl = gsap.timeline({ onComplete });
    tl.to({}, { duration: 2.5 }); // portal visible for 2.5s
    tl.to({ val: 1 }, {
      val: 0,
      duration: 1.2,
      onUpdate() { setOpacity(this.targets()[0].val); },
    });
    return () => { tl.kill(); };
  }, [onComplete]);

  useFrame((_, dt) => {
    if (ringRef.current) ringRef.current.rotation.z += dt * 0.5;
  });

  if (opacity <= 0) return null;

  return (
    <group position={[0, 0, 30]}>
      {/* Outer ring */}
      <mesh ref={ringRef}>
        <torusGeometry args={[6, 0.15, 16, 64]} />
        <meshStandardMaterial
          color="#c9a84c"
          emissive="#c9a84c"
          emissiveIntensity={2}
          transparent
          opacity={opacity}
        />
      </mesh>
      {/* Inner glow disc */}
      <mesh ref={portalRef}>
        <circleGeometry args={[5.5, 64]} />
        <meshStandardMaterial
          color="#1a0a3c"
          emissive="#6b21a8"
          emissiveIntensity={0.8}
          transparent
          opacity={opacity * 0.7}
        />
      </mesh>
    </group>
  );
}

/* ─── Floating Island ─────────────────────────────────────────── */
function FloatingIsland({
  position,
  capsule,
  isTarget,
}: {
  position: [number, number, number];
  capsule: CapsuleData;
  isTarget: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const domeRef = useRef<THREE.Mesh>(null);
  const [countdown, setCountdown] = useState("");
  const opensAt = useMemo(() => new Date(capsule.opensAt), [capsule.opensAt]);
  const isOpen = useMemo(() => opensAt.getTime() <= Date.now(), [opensAt]);

  useEffect(() => {
    const iv = setInterval(() => setCountdown(formatCountdown(opensAt)), 1000);
    return () => clearInterval(iv);
  }, [opensAt]);

  useFrame((_, dt) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += dt * 0.03;
    }
  });

  return (
    <Float speed={0.4} rotationIntensity={0.1} floatIntensity={0.6}>
      <group ref={groupRef} position={position}>
        {/* Black marble pedestal */}
        <mesh position={[0, -1.2, 0]}>
          <cylinderGeometry args={[2.2, 2.8, 0.6, 32]} />
          <meshStandardMaterial
            color="#0a0a0a"
            roughness={0.15}
            metalness={0.85}
          />
        </mesh>
        {/* Golden rim on pedestal */}
        <mesh position={[0, -0.88, 0]}>
          <torusGeometry args={[2.2, 0.06, 8, 64]} />
          <meshStandardMaterial
            color="#c9a84c"
            emissive="#c9a84c"
            emissiveIntensity={1.2}
            metalness={1}
            roughness={0.2}
          />
        </mesh>
        {/* Rock base */}
        <mesh position={[0, -2.2, 0]}>
          <dodecahedronGeometry args={[3, 1]} />
          <meshStandardMaterial
            color="#1a1020"
            roughness={0.9}
            metalness={0.1}
          />
        </mesh>

        {/* Glass dome */}
        <mesh ref={domeRef} position={[0, 1.5, 0]}>
          <sphereGeometry args={[2.8, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial
            transmission={0.92}
            thickness={0.4}
            roughness={0.05}
            ior={1.5}
            color="#e0e0ff"
            transparent
            opacity={0.3}
            envMapIntensity={0.5}
          />
        </mesh>

        {/* Capsule object inside dome */}
        <group position={[0, 0.3, 0]}>
          {/* Main capsule body */}
          <mesh>
            <capsuleGeometry args={[0.5, 1.0, 16, 32]} />
            <meshStandardMaterial
              color={isTarget ? "#2a1050" : "#1a0830"}
              roughness={0.3}
              metalness={0.7}
            />
          </mesh>
          {/* Gold band */}
          <mesh position={[0, 0, 0]}>
            <torusGeometry args={[0.52, 0.06, 8, 32]} />
            <meshStandardMaterial
              color="#c9a84c"
              emissive="#c9a84c"
              emissiveIntensity={isTarget ? 1.5 : 0.8}
              metalness={1}
              roughness={0.2}
            />
          </mesh>
          {/* Lock emblem */}
          {!isOpen && (
            <mesh position={[0, 0, 0.55]} rotation={[0, 0, 0]}>
              <boxGeometry args={[0.15, 0.2, 0.05]} />
              <meshStandardMaterial
                color="#c9a84c"
                emissive="#c9a84c"
                emissiveIntensity={0.6}
              />
            </mesh>
          )}
        </group>

        {/* Golden orbital rings */}
        <GoldenRings isTarget={isTarget} />

        {/* Countdown text */}
        <Text
          position={[0, -1.7, 2.5]}
          fontSize={0.22}
          color="#c9a84c"
          anchorX="center"
          anchorY="middle"
        >
          {countdown}
        </Text>
        {/* Title */}
        <Text
          position={[0, -2.1, 2.5]}
          fontSize={0.16}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          maxWidth={4}
        >
          {capsule.title || capsule.recipientName}
        </Text>
      </group>
    </Float>
  );
}

/* ─── Golden Rings around capsule ─────────────────────────────── */
function GoldenRings({ isTarget }: { isTarget: boolean }) {
  const ref1 = useRef<THREE.Mesh>(null);
  const ref2 = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    if (ref1.current) ref1.current.rotation.x += dt * 0.3;
    if (ref2.current) ref2.current.rotation.z += dt * 0.2;
  });

  const emissive = isTarget ? 1.5 : 0.6;

  return (
    <group position={[0, 0.3, 0]}>
      <mesh ref={ref1} rotation={[0.4, 0, 0]}>
        <torusGeometry args={[1.1, 0.02, 8, 64]} />
        <meshStandardMaterial
          color="#c9a84c"
          emissive="#c9a84c"
          emissiveIntensity={emissive}
          transparent
          opacity={0.8}
        />
      </mesh>
      <mesh ref={ref2} rotation={[1.2, 0.5, 0]}>
        <torusGeometry args={[1.3, 0.015, 8, 64]} />
        <meshStandardMaterial
          color="#c9a84c"
          emissive="#c9a84c"
          emissiveIntensity={emissive}
          transparent
          opacity={0.6}
        />
      </mesh>
    </group>
  );
}

/* ─── Particles (golden dust) ─────────────────────────────────── */
function GoldenParticles({ count = 800 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 100;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 60;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 100;
    }
    return arr;
  }, [count]);

  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.y += dt * 0.005;
      const pos = ref.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < count; i++) {
        pos[i * 3 + 1] += dt * 0.08;
        if (pos[i * 3 + 1] > 30) pos[i * 3 + 1] = -30;
      }
      ref.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={count}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        color="#c9a84c"
        transparent
        opacity={0.7}
        sizeAttenuation
      />
    </points>
  );
}

/* ─── Fireflies ───────────────────────────────────────────────── */
function Fireflies({ count = 50 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 40;
      arr[i * 3 + 1] = Math.random() * 15;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (ref.current) {
      const t = clock.getElapsedTime();
      const pos = ref.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < count; i++) {
        pos[i * 3] += Math.sin(t + i) * 0.002;
        pos[i * 3 + 1] += Math.cos(t * 0.5 + i * 2) * 0.003;
      }
      ref.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={count}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.12}
        color="#f0e68c"
        transparent
        opacity={0.9}
        sizeAttenuation
      />
    </points>
  );
}

/* ─── Nebula background ───────────────────────────────────────── */
function Nebula() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.002;
  });
  return (
    <mesh ref={ref} position={[0, 0, -60]}>
      <planeGeometry args={[200, 100]} />
      <meshBasicMaterial
        color="#2d1060"
        transparent
        opacity={0.15}
      />
    </mesh>
  );
}

/* ─── Camera Fly-in Animation ─────────────────────────────────── */
function CameraFlyIn({
  targetPosition,
  onArrive,
}: {
  targetPosition: [number, number, number];
  onArrive: () => void;
}) {
  const { camera } = useThree();
  const arrived = useRef(false);

  useEffect(() => {
    // Start far away, looking at portal
    camera.position.set(0, 2, 45);
    camera.lookAt(0, 0, 0);

    const tl = gsap.timeline({
      onComplete: () => {
        if (!arrived.current) {
          arrived.current = true;
          onArrive();
        }
      },
    });

    // Phase 1: fly through portal
    tl.to(camera.position, {
      x: 0, y: 3, z: 20,
      duration: 2.5,
      ease: "power2.inOut",
    });

    // Phase 2: approach the target capsule island
    tl.to(camera.position, {
      x: targetPosition[0] * 0.6,
      y: targetPosition[1] + 4,
      z: targetPosition[2] + 10,
      duration: 3.5,
      ease: "power1.inOut",
    });

    return () => { tl.kill(); };
  }, [camera, targetPosition, onArrive]);

  return null;
}

/* ─── Light Rays ──────────────────────────────────────────────── */
function LightRays() {
  return (
    <group>
      <spotLight
        position={[10, 30, 10]}
        angle={0.2}
        penumbra={1}
        intensity={2}
        color="#c9a84c"
        castShadow
      />
      <spotLight
        position={[-15, 20, -5]}
        angle={0.3}
        penumbra={0.8}
        intensity={1}
        color="#6b21a8"
      />
      <pointLight position={[0, 0, 0]} intensity={0.5} color="#ffd700" />
    </group>
  );
}

/* ─── Main Scene ──────────────────────────────────────────────── */
function SanctuaryScene({
  capsules,
  newCapsuleSlug,
}: {
  capsules: CapsuleData[];
  newCapsuleSlug: string;
}) {
  const [portalDone, setPortalDone] = useState(false);
  const [arrived, setArrived] = useState(false);

  // Position islands in a circle
  const islands = useMemo(() => {
    const count = Math.max(capsules.length, 1);
    const radius = count <= 3 ? 12 : 8 + count * 2.5;
    return capsules.map((cap, i) => {
      const angle = (i / count) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = (Math.random() - 0.5) * 4;
      return {
        capsule: cap,
        position: [x, y, z] as [number, number, number],
        isTarget: cap.slug === newCapsuleSlug,
      };
    });
  }, [capsules, newCapsuleSlug]);

  const targetIsland = islands.find((i) => i.isTarget) || islands[0];
  const targetPos = targetIsland?.position || [0, 0, 0];

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.15} color="#e0d0ff" />
      <LightRays />
      <fog attach="fog" args={["#060218", 20, 90]} />

      {/* Background stars */}
      <Stars radius={80} depth={60} count={3000} factor={3} saturation={0.3} fade speed={0.3} />
      <Nebula />

      {/* Portal */}
      {!portalDone && <GoldenPortal onComplete={() => setPortalDone(true)} />}

      {/* Camera animation */}
      <CameraFlyIn
        targetPosition={targetPos as [number, number, number]}
        onArrive={() => setArrived(true)}
      />

      {/* Particles */}
      <GoldenParticles count={600} />
      <Fireflies count={40} />

      {/* Islands */}
      {islands.map((island, i) => (
        <FloatingIsland
          key={island.capsule.slug || i}
          position={island.position}
          capsule={island.capsule}
          isTarget={island.isTarget}
        />
      ))}

      {/* Controls — enabled after camera arrives */}
      {arrived && (
        <OrbitControls
          enablePan={false}
          enableDamping
          dampingFactor={0.03}
          rotateSpeed={0.3}
          zoomSpeed={0.5}
          minDistance={5}
          maxDistance={50}
          maxPolarAngle={Math.PI * 0.75}
        />
      )}

      {/* Post-processing */}
      <EffectComposer>
        <Bloom
          luminanceThreshold={0.3}
          luminanceSmoothing={0.9}
          intensity={1.2}
        />
        <Vignette eskil={false} offset={0.2} darkness={0.8} />
        <ToneMapping />
      </EffectComposer>
    </>
  );
}

/* ─── Overlay UI (share link + button) ────────────────────────── */
function SanctuaryUI({
  slug,
  onViewCapsules,
}: {
  slug: string;
  onViewCapsules: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 5, duration: 1 }}
      className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-4"
    >
      {/* Share link */}
      <div
        className="rounded-2xl px-6 py-3 border border-white/[0.08] text-center"
        style={{ background: "rgba(6,2,18,0.7)", backdropFilter: "blur(12px)" }}
      >
        <p className="text-gray-500 text-[10px] uppercase tracking-widest mb-1">
          Lien de partage
        </p>
        <p className="text-xs font-mono" style={{ color: "#c9a84c" }}>
          starnomina.com/capsule/open/{slug}
        </p>
      </div>
      {/* CTA */}
      <motion.button
        onClick={onViewCapsules}
        className="font-bold py-3.5 px-10 rounded-2xl text-sm text-black"
        style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        Voir mes capsules
      </motion.button>
    </motion.div>
  );
}

/* ─── Loading screen ──────────────────────────────────────────── */
function LoadingScreen() {
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#060218]">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
        className="w-12 h-12 border-2 border-[#c9a84c] border-t-transparent rounded-full"
      />
      <p className="mt-4 text-sm text-gray-500 tracking-widest uppercase">
        Ouverture du sanctuaire…
      </p>
    </div>
  );
}

/* ─── Main Export ─────────────────────────────────────────────── */
export default function CapsuleSanctuary({
  capsules,
  newCapsuleSlug,
  onViewCapsules,
}: SanctuaryProps) {
  const [ready, setReady] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-[#060218]">
      {!ready && <LoadingScreen />}

      <Canvas
        shadows
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
        }}
        camera={{ fov: 55, near: 0.1, far: 200 }}
        onCreated={() => setReady(true)}
      >
        <Suspense fallback={null}>
          <SanctuaryScene
            capsules={capsules}
            newCapsuleSlug={newCapsuleSlug}
          />
        </Suspense>
      </Canvas>

      {/* UI overlay */}
      {ready && (
        <SanctuaryUI slug={newCapsuleSlug} onViewCapsules={onViewCapsules} />
      )}
    </div>
  );
}
