import React, { useEffect, useRef } from 'react';
import { View, Image, Animated, StyleSheet, Easing, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const LOGO_SIZE = Math.min(width * 0.62, 260);

export default function AnimatedSplash({ onFinish }) {
  // 0.0s - Ignition (Merkez kivilcim ve enerji halkalari)
  const sparkScale = useRef(new Animated.Value(0.1)).current;
  const sparkOpacity = useRef(new Animated.Value(0)).current;
  const ringRedScale = useRef(new Animated.Value(0.3)).current;
  const ringRedOpacity = useRef(new Animated.Value(0)).current;
  const ringGreenScale = useRef(new Animated.Value(0.3)).current;
  const ringGreenOpacity = useRef(new Animated.Value(0)).current;

  // 0.4s - 1.2s - Facet Assembly & Emerald Ascent
  const logoScale = useRef(new Animated.Value(0.72)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoTranslateY = useRef(new Animated.Value(18)).current;
  const beamTranslateX = useRef(new Animated.Value(-LOGO_SIZE)).current;
  const beamOpacity = useRef(new Animated.Value(0)).current;

  // 1.6s - Apex Lock
  const lockRingScale = useRef(new Animated.Value(0.85)).current;
  const lockRingOpacity = useRef(new Animated.Value(0)).current;

  // 2.0s - Final Resolve (Ana uygulamaya gecis)
  const containerOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      // Asama 1: Ignition (0.0s - 0.4s)
      Animated.parallel([
        Animated.timing(sparkOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(sparkScale, {
          toValue: 1.2,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ringRedOpacity, {
          toValue: 0.65,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(ringRedScale, {
          toValue: 1.35,
          duration: 420,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // Asama 2: Facet Assembly & Emerald Ascent (0.4s - 1.2s)
      Animated.parallel([
        Animated.timing(sparkOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(ringRedOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 7,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(logoTranslateY, {
          toValue: 0,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        // Emerald Ascent isik huzmesi gecisi
        Animated.sequence([
          Animated.delay(140),
          Animated.parallel([
            Animated.timing(beamOpacity, {
              toValue: 0.85,
              duration: 180,
              useNativeDriver: true,
            }),
            Animated.timing(beamTranslateX, {
              toValue: LOGO_SIZE,
              duration: 520,
              easing: Easing.inOut(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(beamOpacity, {
            toValue: 0,
            duration: 160,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Asama 3: Apex Lock (1.2s - 1.65s)
      Animated.parallel([
        Animated.timing(ringGreenOpacity, {
          toValue: 0.55,
          duration: 160,
          useNativeDriver: true,
        }),
        Animated.timing(ringGreenScale, {
          toValue: 1.45,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(lockRingOpacity, {
          toValue: 0.45,
          duration: 160,
          useNativeDriver: true,
        }),
        Animated.timing(lockRingScale, {
          toValue: 1.25,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // Kisa bekleme & Final Resolve (1.65s - 2.2s)
      Animated.parallel([
        Animated.timing(ringGreenOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(lockRingOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(220),
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 340,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (onFinish) onFinish();
    });

    const hapticTimer = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 1150);

    return () => clearTimeout(hapticTimer);
  }, []);

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]} pointerEvents="auto">
      {/* Ignition Merkez Parlama */}
      <Animated.View
        style={[
          styles.ignitionCore,
          {
            opacity: sparkOpacity,
            transform: [{ scale: sparkScale }],
          },
        ]}
      />

      {/* Kirmizi Enerji Halkasi (#E11D48) */}
      <Animated.View
        style={[
          styles.pulseRing,
          {
            borderColor: '#E11D48',
            opacity: ringRedOpacity,
            transform: [{ scale: ringRedScale }],
          },
        ]}
      />

      {/* Zumrut Yesili Enerji Halkasi (#10B981) */}
      <Animated.View
        style={[
          styles.pulseRing,
          {
            borderColor: '#10B981',
            opacity: ringGreenOpacity,
            transform: [{ scale: ringGreenScale }],
          },
        ]}
      />

      {/* Apex Lock Ic Halka */}
      <Animated.View
        style={[
          styles.innerLockRing,
          {
            opacity: lockRingOpacity,
            transform: [{ scale: lockRingScale }],
          },
        ]}
      />

      {/* Ana VEXA Finance Logosu (Dogrudan mevcut assets/icon.png) */}
      <Animated.View
        style={[
          styles.logoWrapper,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }, { translateY: logoTranslateY }],
          },
        ]}
      >
        <Image
          source={require('../../assets/icon.png')}
          style={styles.logoImage}
          resizeMode="contain"
        />

        {/* Emerald Ascent Isik Gecisi */}
        <Animated.View
          style={[
            styles.lightSweep,
            {
              opacity: beamOpacity,
              transform: [{ translateX: beamTranslateX }, { rotate: '28deg' }],
            },
          ]}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0D0F12',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  ignitionCore: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#F8FAFC',
    shadowColor: '#E11D48',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 18,
  },
  pulseRing: {
    position: 'absolute',
    width: LOGO_SIZE * 0.92,
    height: LOGO_SIZE * 0.92,
    borderRadius: (LOGO_SIZE * 0.92) / 2,
    borderWidth: 2,
  },
  innerLockRing: {
    position: 'absolute',
    width: LOGO_SIZE * 0.78,
    height: LOGO_SIZE * 0.78,
    borderRadius: (LOGO_SIZE * 0.78) / 2,
    borderWidth: 1.5,
    borderColor: 'rgba(248, 250, 252, 0.35)',
  },
  logoWrapper: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: 28,
  },
  logoImage: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
  lightSweep: {
    position: 'absolute',
    width: 34,
    height: LOGO_SIZE * 1.5,
    backgroundColor: 'rgba(16, 185, 129, 0.28)',
  },
});
