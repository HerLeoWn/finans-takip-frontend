import React, { useEffect, useRef } from 'react';
import { View, Image, Animated, StyleSheet, Easing, Dimensions, StatusBar } from 'react-native';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const HERO_SIZE = Math.min(width * 0.78, 320);

export default function AnimatedSplash({ onFinish }) {
  const finishedRef = useRef(false);

  const finishSafely = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (onFinish) onFinish();
  };

  // Sahne 1: Ortam isigi ve enerji halkasi
  const auraOpacity = useRef(new Animated.Value(0)).current;
  const auraScale = useRef(new Animated.Value(0.65)).current;

  // Sahne 2: Gercek VEXA Finance logosunun kristal acilisi
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.84)).current;
  const logoTranslateY = useRef(new Animated.Value(16)).current;

  // Sahne 3: Kristal yuzey uzerinden gecen isik yansimasi (glare sweep)
  const glareTranslateX = useRef(new Animated.Value(-HERO_SIZE)).current;
  const glareOpacity = useRef(new Animated.Value(0)).current;

  // Sahne 4: Apex Lock cift renkli enerji dalgasi
  const ringRedScale = useRef(new Animated.Value(0.82)).current;
  const ringRedOpacity = useRef(new Animated.Value(0)).current;
  const ringGreenScale = useRef(new Animated.Value(0.82)).current;
  const ringGreenOpacity = useRef(new Animated.Value(0)).current;

  // Sahne 5: Ana uygulamaya gecis
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const safetyTimer = setTimeout(finishSafely, 2900);

    const anim = Animated.sequence([
      // 1. Ignition: Arka planda kizil-zumrut aura belirmesi (0.0s - 0.5s)
      Animated.parallel([
        Animated.timing(auraOpacity, {
          toValue: 1,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(auraScale, {
          toValue: 1.05,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // 2. Gercek Logonun Sahneye Oturmasi (0.45s - 1.1s)
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 580,
          easing: Easing.out(Easing.back(1.15)),
          useNativeDriver: true,
        }),
        Animated.timing(logoTranslateY, {
          toValue: 0,
          duration: 540,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // 3. Kristal Parlamanin Logo Uzerinden Gecmesi & Apex Lock Halkalari (1.1s - 1.95s)
      Animated.parallel([
        Animated.sequence([
          Animated.timing(glareOpacity, {
            toValue: 0.75,
            duration: 160,
            useNativeDriver: true,
          }),
          Animated.timing(glareTranslateX, {
            toValue: HERO_SIZE,
            duration: 620,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(glareOpacity, {
            toValue: 0,
            duration: 160,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.delay(180),
          Animated.parallel([
            Animated.timing(ringRedOpacity, {
              toValue: 0.55,
              duration: 180,
              useNativeDriver: true,
            }),
            Animated.timing(ringRedScale, {
              toValue: 1.24,
              duration: 560,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(ringGreenOpacity, {
              toValue: 0.65,
              duration: 180,
              useNativeDriver: true,
            }),
            Animated.timing(ringGreenScale, {
              toValue: 1.14,
              duration: 560,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(ringRedOpacity, {
              toValue: 0,
              duration: 240,
              useNativeDriver: true,
            }),
            Animated.timing(ringGreenOpacity, {
              toValue: 0,
              duration: 240,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),

      // 4. Final Resolve (2.0s - 2.65s)
      Animated.delay(220),
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 340,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    anim.start(() => finishSafely());

    const h1 = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 1050);

    return () => {
      clearTimeout(safetyTimer);
      clearTimeout(h1);
      anim.stop();
    };
  }, []);

  return (
    <Animated.View style={[styles.screen, { opacity: screenOpacity }]}>
      <StatusBar barStyle="light-content" backgroundColor="#0C0E11" />

      {/* Arka Plan Ortam Parlamasi */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ambientWrapper,
          { opacity: auraOpacity, transform: [{ scale: auraScale }] },
        ]}
      >
        <View style={styles.crimsonGlow} />
        <View style={styles.emeraldGlow} />
      </Animated.View>

      {/* Apex Lock Enerji Halkalari */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulseRing,
          {
            borderColor: '#E11D48',
            opacity: ringRedOpacity,
            transform: [{ scale: ringRedScale }],
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulseRingInner,
          {
            borderColor: '#00B87C',
            opacity: ringGreenOpacity,
            transform: [{ scale: ringGreenScale }],
          },
        ]}
      />

      {/* Gercek Yuksek Cozunurluklu VEXA Finance Logosu */}
      <Animated.View
        style={[
          styles.logoContainer,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }, { translateY: logoTranslateY }],
          },
        ]}
      >
        <Image
          source={require('../../assets/icon.png')}
          style={styles.heroImage}
          resizeMode="contain"
        />

        {/* Kristal Yuzey Isik Yansimasi */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.glareBeam,
            {
              opacity: glareOpacity,
              transform: [{ translateX: glareTranslateX }, { rotate: '25deg' }],
            },
          ]}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0C0E11',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ambientWrapper: {
    position: 'absolute',
    width: HERO_SIZE * 1.2,
    height: HERO_SIZE * 1.2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  crimsonGlow: {
    position: 'absolute',
    left: 18,
    top: 28,
    width: HERO_SIZE * 0.55,
    height: HERO_SIZE * 0.55,
    borderRadius: 999,
    backgroundColor: 'rgba(225, 29, 72, 0.14)',
  },
  emeraldGlow: {
    position: 'absolute',
    right: 18,
    top: 20,
    width: HERO_SIZE * 0.55,
    height: HERO_SIZE * 0.55,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 184, 124, 0.14)',
  },
  pulseRing: {
    position: 'absolute',
    width: HERO_SIZE * 0.88,
    height: HERO_SIZE * 0.88,
    borderRadius: (HERO_SIZE * 0.88) / 2,
    borderWidth: 1.5,
  },
  pulseRingInner: {
    position: 'absolute',
    width: HERO_SIZE * 0.78,
    height: HERO_SIZE * 0.78,
    borderRadius: (HERO_SIZE * 0.78) / 2,
    borderWidth: 1.5,
  },
  logoContainer: {
    width: HERO_SIZE,
    height: HERO_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: 32,
  },
  heroImage: {
    width: HERO_SIZE,
    height: HERO_SIZE,
  },
  glareBeam: {
    position: 'absolute',
    width: 38,
    height: HERO_SIZE * 1.6,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
});
