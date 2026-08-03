/**
 * StarNomina — Premium Tab Navigator
 *
 * 5 tabs with luxury gold active styling.
 * Accueil | Étoiles | Capsules | Collection | Profil
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { DS } from "@/design";
import { useI18n } from "@/i18n";

function TabIcon({ name, color, focused }: { name: string; color: string; focused: boolean }) {
  const iconMap: Record<string, string> = {
    home: "star-four-points-outline",
    stars: "star-shooting",
    sky: "weather-night",
    capsules: "treasure-chest",
    collection: "file-certificate-outline",
    profile: "account-circle-outline",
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
      initialRouteName="index"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: DS.gold,
        tabBarInactiveTintColor: DS.textMuted,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: "600",
          letterSpacing: 0.5,
          marginTop: -2,
        },
        tabBarStyle: {
          backgroundColor: "rgba(2,1,8,0.96)",
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: DS.goldBorder,
          height: Platform.OS === "ios" ? 88 : 72,
          paddingTop: 8,
          paddingBottom: Platform.OS === "ios" ? 28 : 16,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Accueil",
          tabBarIcon: ({ color, focused }) => <TabIcon name="home" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="stars"
        options={{
          title: "Étoiles",
          tabBarIcon: ({ color, focused }) => <TabIcon name="stars" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="capsules"
        options={{
          title: "Capsules",
          tabBarIcon: ({ color, focused }) => <TabIcon name="capsules" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="collection"
        options={{
          title: "Collection",
          tabBarIcon: ({ color, focused }) => <TabIcon name="collection" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="about"
        options={{
          title: "Profil",
          tabBarIcon: ({ color, focused }) => <TabIcon name="profile" color={color} focused={focused} />,
        }}
      />
      {/* Hidden tabs */}
      <Tabs.Screen name="sky" options={{ href: null }} />
      <Tabs.Screen name="lookup" options={{ href: null }} />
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
