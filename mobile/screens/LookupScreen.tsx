import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Easing,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { API_BASE } from "../config";
import { playTap, playSuccess, playError } from "../sounds";

type Props = { navigation: StackNavigationProp<RootStackParamList, "FindStar"> };

const { width } = Dimensions.get("window");

// Floating particles
const PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  x: Math.random() * width,
  y: Math.random() * 600,
  size: Math.random() * 2 + 1,
  speed: Math.random() * 4000 + 3000,
}));

function FloatingParticle({ p }: { p: (typeof PARTICLES)[0] }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: p.speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: p.speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: p.x,
        top: p.y,
        width: p.size,
        height: p.size,
        borderRadius: p.size,
        backgroundColor: "rgba(255,215,0,0.4)",
        opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.6] }),
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -20] }) }],
      }}
    />
  );
}

export default function LookupScreen({ navigation }: Props) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  // Animations
  const titleY = useRef(new Animated.Value(-30)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const inputScale = useRef(new Animated.Value(0.9)).current;
  const inputOpacity = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(0)).current;
  const hintY = useRef(new Animated.Value(40)).current;
  const hintOpacity = useRef(new Animated.Value(0)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(150, [
      Animated.parallel([
        Animated.spring(titleY, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
        Animated.timing(titleOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(inputScale, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(inputOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      Animated.spring(btnScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(hintY, { toValue: 0, tension: 40, friction: 8, useNativeDriver: true }),
        Animated.timing(hintOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    ]).start();

    // Scanning line animation
    Animated.loop(
      Animated.timing(scanLineAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const handleLookup = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      playError();
      Alert.alert("Enter Code", "Please enter your registration code from your certificate.");
      return;
    }
    playTap();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        playError();
        Alert.alert("Not Found", data.error ?? "Star not found in registry. Check your registration code.");
        return;
      }
      playSuccess();
      navigation.navigate("StarDashboard", { code: trimmed });
    } catch {
      playError();
      Alert.alert("Connection Error", "Could not reach the Star4you registry. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Floating particles */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {PARTICLES.map((p, i) => (
          <FloatingParticle key={i} p={p} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Animated title */}
        <Animated.View style={{ opacity: titleOpacity, transform: [{ translateY: titleY }] }}>
          <Text style={styles.emoji}>🔭</Text>
          <Text style={styles.title}>Star Registry Lookup</Text>
          <Text style={styles.subtitle}>
            Enter the registration code printed on your star certificate to access your star&apos;s details.
          </Text>
        </Animated.View>

        {/* Input with scan effect */}
        <Animated.View style={[styles.inputWrap, { opacity: inputOpacity, transform: [{ scale: inputScale }] }]}>
          <LinearGradient
            colors={["rgba(99,102,241,0.08)", "rgba(99,102,241,0.02)"]}
            style={styles.inputContainer}
          >
            <Text style={styles.inputLabel}>REGISTRATION CODE</Text>
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="SR-2026-XXXXXX"
              placeholderTextColor="#4b5563"
              style={styles.input}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={14}
              onSubmitEditing={handleLookup}
            />
            {/* Scan line */}
            <Animated.View
              style={[
                styles.scanLine,
                {
                  transform: [
                    {
                      translateX: scanLineAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-width, width],
                      }),
                    },
                  ],
                },
              ]}
            />
          </LinearGradient>
        </Animated.View>

        {/* Button */}
        <Animated.View style={{ transform: [{ scale: btnScale }] }}>
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLookup}
            disabled={loading}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={loading ? ["#9ca3af", "#6b7280"] : ["#FFD700", "#FFA500"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.buttonText}>Find My Star 🔭</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Or explore */}
        <TouchableOpacity
          style={styles.exploreLink}
          onPress={() => { playTap(); navigation.navigate("Explore"); }}
        >
          <Text style={styles.exploreLinkText}>✨ Or explore stars without a code</Text>
        </TouchableOpacity>

        {/* Hint card */}
        <Animated.View style={{ opacity: hintOpacity, transform: [{ translateY: hintY }] }}>
          <LinearGradient
            colors={["rgba(99,102,241,0.12)", "rgba(99,102,241,0.04)"]}
            style={styles.hint}
          >
            <Text style={styles.hintTitle}>📋 Where is my code?</Text>
            <Text style={styles.hintText}>
              Your registration code is printed on your star certificate and included in the confirmation email you received after your purchase.{"\n\n"}
              Format: <Text style={styles.hintCode}>SR-YYYY-XXXXXX</Text>
            </Text>
          </LinearGradient>
        </Animated.View>

        {/* Demo */}
        <TouchableOpacity
          style={styles.demoButton}
          onPress={() => { playTap(); setCode("SR-2026-DEMO01"); }}
        >
          <Text style={styles.demoText}>🎯 Use demo code</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060612" },
  content: { padding: 24, paddingTop: 24 },
  emoji: { fontSize: 48, textAlign: "center", marginBottom: 12 },
  title: { color: "#FFD700", fontSize: 28, fontWeight: "bold", marginBottom: 8, textAlign: "center" },
  subtitle: { color: "#9ca3af", fontSize: 14, lineHeight: 21, marginBottom: 28, textAlign: "center" },

  inputWrap: { marginBottom: 16 },
  inputContainer: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.2)",
    overflow: "hidden",
  },
  inputLabel: { color: "#6b7280", fontSize: 10, letterSpacing: 2, fontWeight: "bold", marginBottom: 8 },
  input: {
    backgroundColor: "rgba(0,0,0,0.3)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
    color: "#fff",
    fontSize: 20,
    letterSpacing: 3,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    textAlign: "center",
  },
  scanLine: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 100,
    height: 2,
    backgroundColor: "rgba(99,102,241,0.4)",
    borderRadius: 1,
  },

  button: { marginBottom: 16, borderRadius: 50, overflow: "hidden", elevation: 6 },
  buttonDisabled: { opacity: 0.7 },
  buttonGradient: { paddingVertical: 18, alignItems: "center", justifyContent: "center" },
  buttonText: { color: "#000", fontWeight: "bold", fontSize: 17 },

  exploreLink: { alignItems: "center", marginBottom: 24, padding: 8 },
  exploreLinkText: { color: "#a5b4fc", fontSize: 14, fontWeight: "500" },

  hint: {
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.2)",
  },
  hintTitle: { color: "#a5b4fc", fontWeight: "bold", marginBottom: 8, fontSize: 14 },
  hintText: { color: "#6b7280", fontSize: 13, lineHeight: 20 },
  hintCode: { color: "#FFD700", fontFamily: Platform.OS === "ios" ? "Courier" : "monospace", fontWeight: "bold" },
  demoButton: { alignItems: "center", padding: 14, backgroundColor: "rgba(255,255,255,0.03)", borderRadius: 12 },
  demoText: { color: "#6b7280", fontSize: 13 },
});
