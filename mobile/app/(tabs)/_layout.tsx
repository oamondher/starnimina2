// app/(tabs)/_layout.tsx — Tab navigator (themed)
import { MaterialIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { useTheme } from "@/theme";
import { useI18n } from "@/i18n";

export default function TabLayout() {
  const { theme, isDark } = useTheme();
  const { t } = useI18n();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
          borderTopColor: theme.divider,
          height: 64,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("nav.home"),
          tabBarIcon: ({ color }) => <MaterialIcons name="dashboard" size={24} color={color} />,
        }}
      />
      <Tabs.Screen name="lookup" options={{ href: null }} />
      <Tabs.Screen
        name="sky"
        options={{
          title: t("nav.sky"),
          tabBarIcon: ({ color }) => <MaterialIcons name="nightlight-round" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="stars"
        options={{
          title: t("nav.downloads"),
          tabBarIcon: ({ color }) => <MaterialIcons name="download" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="about"
        options={{
          title: t("nav.menu"),
          tabBarIcon: ({ color }) => <MaterialIcons name="menu" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
