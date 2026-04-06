import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

interface CustomSplashProps {
  onFinish: () => void;
  splashScreenUrl?: string;
  logoUrl?: string;
  platformName?: string;
  primaryColor?: string;
}

export default function CustomSplash({
  onFinish,
  splashScreenUrl,
  logoUrl,
  platformName,
  primaryColor = "#FF6B00",
}: CustomSplashProps) {
  const logoScale   = useRef(new Animated.Value(0.75)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const exitOpacity = useRef(new Animated.Value(1)).current;
  const logoPulse   = useRef(new Animated.Value(1)).current;
  const spinValue   = useRef(new Animated.Value(0)).current;
  const spinnerOpacity = useRef(new Animated.Value(0)).current;

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  useEffect(() => {
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(logoPulse, {
            toValue: 1.045,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(logoPulse, {
            toValue: 0.965,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(spinnerOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setTimeout(() => {
          Animated.timing(exitOpacity, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }).start(() => onFinish());
        }, 1200);
      });
    });
  }, []);

  // Full-screen custom splash image mode
  if (splashScreenUrl) {
    return (
      <Animated.View style={[styles.root, { opacity: exitOpacity }]}>
        <StatusBar backgroundColor="#000000" barStyle="light-content" translucent={false} />
        <Image
          source={{ uri: splashScreenUrl }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      </Animated.View>
    );
  }

  // Logo + spinner mode (with dynamic logo if set)
  const logoSource = logoUrl
    ? { uri: logoUrl }
    : require("@/assets/images/shiksha_logo.png");

  return (
    <Animated.View style={[styles.root, { opacity: exitOpacity }]}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" translucent={false} />

      <View style={styles.centerSection}>
        <Animated.Image
          source={logoSource}
          style={[
            styles.logo,
            {
              transform: [
                { scale: Animated.multiply(logoScale, logoPulse) },
              ],
              opacity: logoOpacity,
            },
          ]}
          resizeMode="contain"
        />
        {platformName ? (
          <Animated.Text style={[styles.appName, { opacity: logoOpacity }]}>
            {platformName}
          </Animated.Text>
        ) : null}
      </View>

      <Animated.View style={[styles.bottomSection, { opacity: textOpacity }]}>
        <Animated.View style={[styles.spinnerWrap, { opacity: spinnerOpacity }]}>
          <View style={styles.spinnerTrack} />
          <Animated.View
            style={[
              styles.spinnerArc,
              {
                transform: [{ rotate: spin }],
                borderTopColor: primaryColor,
              },
            ]}
          />
        </Animated.View>
        <View style={styles.divider} />
        <Text style={styles.urlText}>www.shikshalok.io</Text>
        <Text style={styles.copyrightText}>© ShikshaLok 2026 — All rights reserved</Text>
      </Animated.View>
    </Animated.View>
  );
}

const SPINNER_SIZE = 36;
const SPINNER_THICKNESS = 3;

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
  },
  centerSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  logo: {
    width: width * 0.62,
    height: width * 0.62,
  },
  appName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111111",
    letterSpacing: 0.3,
    marginTop: 4,
  },
  bottomSection: {
    alignItems: "center",
    paddingBottom: Platform.OS === "android" ? 36 : 52,
    paddingHorizontal: 24,
  },
  spinnerWrap: {
    width: SPINNER_SIZE,
    height: SPINNER_SIZE,
    marginBottom: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  spinnerTrack: {
    position: "absolute",
    width: SPINNER_SIZE,
    height: SPINNER_SIZE,
    borderRadius: SPINNER_SIZE / 2,
    borderWidth: SPINNER_THICKNESS,
    borderColor: "#E0E0E0",
  },
  spinnerArc: {
    position: "absolute",
    width: SPINNER_SIZE,
    height: SPINNER_SIZE,
    borderRadius: SPINNER_SIZE / 2,
    borderWidth: SPINNER_THICKNESS,
    borderTopColor: "#FF6B00",
    borderRightColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "transparent",
  },
  divider: {
    width: 48,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: "rgba(0,0,0,0.12)",
    marginBottom: 12,
  },
  urlText: {
    fontSize: 13,
    color: "#111111",
    fontWeight: "600",
    letterSpacing: 0.4,
    marginBottom: 5,
  },
  copyrightText: {
    fontSize: 11,
    color: "#777777",
    fontWeight: "400",
    letterSpacing: 0.2,
  },
});
