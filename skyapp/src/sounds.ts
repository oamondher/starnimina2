import { Platform } from "react-native";

let isMuted = false;
let audioConfigured = false;

export function toggleMute() { isMuted = !isMuted; return isMuted; }
export function getIsMuted() { return isMuted; }

async function ensureAudioConfigured() {
  if (audioConfigured) return;
  audioConfigured = true;
  try {
    const { Audio } = await import("expo-av");
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false, shouldDuckAndroid: true });
  } catch {}
}

export async function playTap() {
  if (isMuted) return;
  try { const { default: H } = await import("expo-haptics"); await H.impactAsync(H.ImpactFeedbackStyle.Light); } catch {}
}

export async function playSuccess() {
  if (isMuted) return;
  try { const { default: H } = await import("expo-haptics"); await H.notificationAsync(H.NotificationFeedbackType.Success); } catch {}
}

export async function playWhoosh() {
  if (isMuted) return;
  try { const { default: H } = await import("expo-haptics"); await H.impactAsync(H.ImpactFeedbackStyle.Medium); } catch {}
}

export async function playTwinkle() {
  if (isMuted) return;
  try { const { default: H } = await import("expo-haptics"); await H.impactAsync(H.ImpactFeedbackStyle.Soft); } catch {}
}

export async function playError() {
  if (isMuted) return;
  try { const { default: H } = await import("expo-haptics"); await H.notificationAsync(H.NotificationFeedbackType.Error); } catch {}
}

export async function playLockOn() {
  if (isMuted) return;
  try {
    const { default: H } = await import("expo-haptics");
    await H.notificationAsync(H.NotificationFeedbackType.Warning);
    setTimeout(async () => { await H.notificationAsync(H.NotificationFeedbackType.Success); }, 200);
  } catch {}
}
