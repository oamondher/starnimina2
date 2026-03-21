import Constants from "expo-constants";

let apiUrl = "https://star4you.tn";

try {
  const extra = Constants.expoConfig?.extra ?? {};
  if (extra.apiUrl) apiUrl = extra.apiUrl;
} catch {}

export const API_BASE: string = __DEV__
  ? "http://10.0.2.2:3000"
  : apiUrl;
