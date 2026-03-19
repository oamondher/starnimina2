import Constants from "expo-constants";

/**
 * Central configuration for the StarNomina mobile app.
 *
 * The API URL is read from app.json → expo.extra.apiUrl.
 * Change it there before building for production.
 *
 * For local development, override with __DEV__ check below.
 */
const extra = Constants.expirationDate ? {} : (Constants.expoConfig?.extra ?? {});

export const API_BASE: string = __DEV__
  ? "http://10.0.2.2:3000" // Android emulator → host machine localhost
  : (extra as Record<string, string>).apiUrl ?? "https://starnomina.com";
