/**
 * Star4you — Tab Navigator (Cinematic Luxury)
 *
 * Floating glass tab bar with glow indicators.
 * Minimal icons, gold active state, transparent background.
 */
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { DS } from "@/design";
import { useI18n } from "@/i18n";

function TabIcon({ name, color, focused }: { name: string; color: string; focused: boolean }) {
  const iconMap: Record<string, any> = {
    home: "star-four-points-outline",
    sky: "weather-night",
    docs: "file-document-outline",
    menu: "tune-vertical",
  };
  return (
    <View style={{ alignItems: "center" }}>
      {focused && <View style={s.activeDot} />}
      <MaterialCommunityIcons name={iconMap[name] as any} size={22} color={color} />
    </View>
  );
}

export default function TabLayout() {
  const { t } = useI18n();

  return (
    <Tabs
      initialRouteName="sky"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: DS.gold,
        tabBarInactiveTintColor: DS.textMuted,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "500",
          letterSpacing: 0.8,
          marginTop: -2,
        },
        tabBarStyle: {
          backgroundColor: "rgba(3,7,20,0.92)",
          borderTopWidth: 1,
          borderTopColor: DS.bgGlassBorder,
          height: Platform.OS === "ios" ? 88 : 64,
          paddingTop: 8,
          paddingBottom: Platform.OS === "ios" ? 28 : 8,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen
        name="sky"
        options={{
          title: t("nav.sky"),
          tabBarIcon: ({ color, focused }) => <TabIcon name="sky" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: t("nav.home"),
          tabBarIcon: ({ color, focused }) => <TabIcon name="home" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen name="lookup" options={{ href: null }} />
      <Tabs.Screen
        name="stars"
        options={{
          title: t("nav.downloads"),
          tabBarIcon: ({ color, focused }) => <TabIcon name="docs" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="about"
        options={{
          title: t("nav.menu"),
          tabBarIcon: ({ color, focused }) => <TabIcon name="menu" color={color} focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const s = StyleSheet.create({
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: DS.gold,
    marginBottom: 4,
    shadowColor: DS.gold,
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 4,
  },
});
