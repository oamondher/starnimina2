import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Platform,
  BackHandler,
} from "react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { COLORS } from "../theme";
import { API_BASE } from "../config";
import { useI18n } from "../i18n";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "SkyView">;
  route: {
    params?: {
      highlightRa?: number;
      highlightDec?: number;
      highlightName?: string;
    };
  };
};

/**
 * SkyViewScreen - Full WebGL sky engine via WebView
 *
 * Loads the exact same Three.js sky engine as the website (starnomina.com)
 * through a dedicated /embed/sky route, ensuring pixel-perfect parity
 * between the mobile app and the web sky-view.
 */
export default function SkyViewScreen({ navigation, route }: Props) {
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const { t } = useI18n();

  const { highlightRa, highlightDec, highlightName } = route.params ?? {};

  // Build the embed URL with optional star highlight params
  const embedUrl = (() => {
    const base = `${API_BASE}/embed/sky`;
    const params: string[] = [];
    if (highlightRa != null) params.push(`ra=${highlightRa}`);
    if (highlightDec != null) params.push(`dec=${highlightDec}`);
    if (highlightName) params.push(`name=${encodeURIComponent(highlightName)}`);
    return params.length ? `${base}?${params.join("&")}` : base;
  })();

  // Handle messages from the web sky engine
  const onMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === "sky-ready") {
        setLoading(false);
      }
    } catch {
      // ignore
    }
  }, []);

  // Handle Android back button
  useEffect(() => {
    const handler = BackHandler.addEventListener("hardwareBackPress", () => {
      navigation.goBack();
      return true;
    });
    return () => handler.remove();
  }, [navigation]);

  // Navigate to a star from RN side
  const navigateToStar = useCallback(
    (ra: number, dec: number, fov?: number) => {
      webViewRef.current?.postMessage(
        JSON.stringify({ type: "navigateToStar", ra, dec, fov: fov ?? 15 })
      );
    },
    []
  );

  // After WebView loads, navigate to highlight star if params provided
  useEffect(() => {
    if (!loading && highlightRa != null && highlightDec != null) {
      setTimeout(() => navigateToStar(highlightRa, highlightDec), 500);
    }
  }, [loading, highlightRa, highlightDec, navigateToStar]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <WebView
        ref={webViewRef}
        source={{ uri: embedUrl }}
        style={styles.webview}
        onMessage={onMessage}
        onLoadEnd={() => {
          setTimeout(() => setLoading(false), 3000);
        }}
        onError={() => setError(true)}
        onHttpError={() => setError(true)}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        androidLayerType="hardware"
        allowsFullscreenVideo={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        originWhitelist={["https://*", "http://*"]}
        scalesPageToFit={false}
        allowsBackForwardNavigationGestures={false}
        contentMode="mobile"
        injectedJavaScript={`
          const meta = document.createElement('meta');
          meta.setAttribute('name', 'viewport');
          meta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
          document.head.appendChild(meta);
          document.body.style.touchAction = 'none';
          document.body.style.overflow = 'hidden';
          document.body.style.margin = '0';
          document.body.style.padding = '0';
          document.documentElement.style.overflow = 'hidden';
          true;
        `}
      />

      {loading && !error && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.gold} />
          <Text style={styles.loadingText}>{t("sky.loading")}</Text>
          <Text style={styles.loadingSubtext}>{t("sky.engine")}</Text>
        </View>
      )}

      {error && (
        <View style={styles.loadingOverlay}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorText}>{t("sky.error")}</Text>
          <Text style={styles.errorSubtext}>
            {t("sky.errorSub")}
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setError(false);
              setLoading(true);
              webViewRef.current?.reload();
            }}
          >
            <Text style={styles.retryText}>{t("app.retry")}</Text>
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
      >
        <Ionicons name="arrow-back" size={22} color="#fff" />
      </TouchableOpacity>

      {highlightName && (
        <View style={styles.starBanner}>
          <Ionicons name="star" size={14} color={COLORS.gold} />
          <Text style={styles.starBannerText}>{highlightName}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#060612",
  },
  webview: {
    flex: 1,
    backgroundColor: "#060612",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#060612",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  loadingText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "300",
    marginTop: 16,
    letterSpacing: 1,
  },
  loadingSubtext: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 11,
    marginTop: 6,
    letterSpacing: 0.5,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  errorSubtext: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 13,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: COLORS.gold,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24,
  },
  retryText: {
    color: "#000",
    fontSize: 14,
    fontWeight: "700",
  },
  backButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 54 : 40,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  backArrow: {
    color: "#fff",
    fontSize: 20,
    marginTop: -2,
  },
  starBanner: {
    position: "absolute",
    top: Platform.OS === "ios" ? 54 : 40,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.3)",
    zIndex: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  starBannerText: {
    color: COLORS.gold,
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
});
