import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

export interface PageHeroConfig {
  heroEnabled: boolean;
  heroTitle: string;
  heroSubtitle: string;
  heroBadge: string;
  heroCta: string;
  heroGradientFrom: string;
  heroGradientTo: string;
  heroCourseId: string;
  heroImageUrl: string;
}

interface Props {
  config: PageHeroConfig;
  onCtaPress?: () => void;
}

export function PageHero({ config, onCtaPress }: Props) {
  if (!config.heroEnabled) return null;

  return (
    <LinearGradient
      colors={[config.heroGradientFrom || "#6C5CE7", config.heroGradientTo || "#a855f7"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.content}>
        <View style={styles.textBlock}>
          {!!config.heroBadge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{config.heroBadge.toUpperCase()}</Text>
            </View>
          )}
          {!!config.heroTitle && (
            <Text style={styles.title}>{config.heroTitle}</Text>
          )}
          {!!config.heroSubtitle && (
            <Text style={styles.subtitle}>{config.heroSubtitle}</Text>
          )}
          {!!config.heroCta && onCtaPress && (
            <Pressable onPress={onCtaPress} style={styles.cta}>
              <Text style={styles.ctaText}>{config.heroCta}</Text>
            </Pressable>
          )}
        </View>
        {!!config.heroImageUrl && (
          <Image
            source={{ uri: config.heroImageUrl }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 18,
    overflow: "hidden",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    gap: 14,
  },
  textBlock: {
    flex: 1,
  },
  badge: {
    backgroundColor: "rgba(255,255,255,0.22)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    marginBottom: 8,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  title: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    lineHeight: 24,
  },
  subtitle: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  cta: {
    marginTop: 12,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  ctaText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
  },
  thumbnail: {
    width: 84,
    height: 84,
    borderRadius: 14,
    flexShrink: 0,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.25)",
  },
});
