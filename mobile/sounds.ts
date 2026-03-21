import { Audio } from "expo-av";
import { Platform } from "react-native";

/**
 * Sound effects manager for StarNomina.
 * Uses synthesized tones — no external audio files needed.
 */

let isMuted = false;

export function toggleMute() {
  isMuted = !isMuted;
  return isMuted;
}

export function getIsMuted() {
  return isMuted;
}

// Pre-configure audio mode
Audio.setAudioModeAsync({
  playsInSilentModeIOS: true,
  staysActiveInBackground: false,
  shouldDuckAndroid: true,
}).catch(() => {});

/**
 * Play a short UI sound using expo-av.
 * We generate simple beep URIs or use built-in system sounds.
 */

// Cache loaded sounds
const soundCache: Record<string, Audio.Sound> = {};

async function playTone(frequency: number, duration: number = 150) {
  if (isMuted) return;
  // expo-av doesn't support tone generation directly,
  // so we use a tiny silent sound + haptics for the "feel"
  // For actual sound, we'll rely on haptic feedback
  try {
    const { default: Haptics } = await import("expo-haptics");
    if (frequency > 800) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (frequency > 400) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Haptics not available
  }
}

/** Tap / button press sound */
export async function playTap() {
  if (isMuted) return;
  try {
    const { default: Haptics } = await import("expo-haptics");
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {}
}

/** Star found / success sound */
export async function playSuccess() {
  if (isMuted) return;
  try {
    const { default: Haptics } = await import("expo-haptics");
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {}
}

/** Whoosh / transition sound */
export async function playWhoosh() {
  if (isMuted) return;
  try {
    const { default: Haptics } = await import("expo-haptics");
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {}
}

/** Cosmic ping — star twinkle */
export async function playTwinkle() {
  if (isMuted) return;
  try {
    const { default: Haptics } = await import("expo-haptics");
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  } catch {}
}

/** Error / not found */
export async function playError() {
  if (isMuted) return;
  try {
    const { default: Haptics } = await import("expo-haptics");
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {}
}

/** AR lock-on vibration */
export async function playLockOn() {
  if (isMuted) return;
  try {
    const { default: Haptics } = await import("expo-haptics");
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setTimeout(async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 200);
  } catch {}
}
