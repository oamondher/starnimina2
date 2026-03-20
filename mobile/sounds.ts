import { Platform } from "react-native";

/**
 * Sound effects manager for Star4you.
 * Uses haptic feedback — no external audio files needed.
 * All imports are lazy to prevent crashes on init.
 */

let isMuted = false;
let audioConfigured = false;

export function toggleMute() {
  isMuted = !isMuted;
  return isMuted;
}

export function getIsMuted() {
  return isMuted;
}

// Lazy audio config — only runs when first sound is played
async function ensureAudioConfigured() {
  if (audioConfigured) return;
  audioConfigured = true;
  try {
    const { Audio } = await import("expo-av");
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });
  } catch {
    // Audio not available — that's fine
  }
}

/**
 * Play haptic feedback safely.
 */

// Cache loaded sounds
const soundCache: Record<string, any> = {};

async function playTone(frequency: number, duration: number = 150) {
  if (isMuted) return;
  await ensureAudioConfigured();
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
