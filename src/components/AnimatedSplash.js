import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Easing, Dimensions, StatusBar } from 'react-native';
import Svg, { Polygon, Defs, LinearGradient, Stop, Circle, Line } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const STAGE_SIZE = Math.min(width * 0.72, 290);

export default function AnimatedSplash({ onFinish }) {
  // 0.0s - 0.5s: Ignition (Merkez kivilcim ve enerji halkasi)
  const sparkOpacity = useRef(new Animated.Value(0)).current;
  const sparkScale = useRef(new Animated.Value(0.2)).current;
  const ignitionRingScale = useRef(new Animated.Value(0.25)).current;
  const ignitionRingOpacity = useRef(new Animated.Value(0)).current;

  // 0.4s - 1.1s: Base Forms & Facet Assembly (Kirmizi sol kanat + beyaz kristal fasetler)
  const leftWingOpacity = useRef(new Animated.Value(0)).current;
  const leftWingTranslateX = useRef(new Animated.Value(-28)).current;
  const leftWingTranslateY = useRef(new Animated.Value(-18)).current;

  const whiteFacetOpacity = useRef(new Animated.Value(0)).current;
  const whiteFacetScale = useRef(new Animated.Value(0.75)).current;

  // 1.1s - 1.7s: Emerald Ascent (Zumrut yesili yukselis oku + diyagonal isik huzmesi)
  const emeraldOpacity = useRef(new Animated.Value(0)).current;
  const emeraldTranslateX = useRef(new Animated.Value(-22)).current;
  const emeraldTranslateY = useRef(new Animated.Value(26)).current;
  const beamProgress = useRef(new Animated.Value(-STAGE_SIZE)).current;
  const beamOpacity = useRef(new Animated.Value(0)).current;

  // 1.6s - 2.1s: Apex Lock (Cift renkli enerji vurumu ve VEXA FINANCE tipografisi)
  const lockRedScale = useRef(new Animated.Value(0.7)).current;
  const lockRedOpacity = useRef(new Animated.Value(0)).current;
  const lockGreenScale = useRef(new Animated.Value(0.7)).current;
  const lockGreenOpacity = useRef(new Animated.Value(0)).current;

  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(12)).current;

  // 2.2s - 2.65s: Final Resolve
  const rootOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      // 1. Ignition (0.0s - 0.45s)
      Animated.parallel([
        Animated.timing(sparkOpacity, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(sparkScale, {
          toValue: 1.35,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ignitionRingOpacity, {
          toValue: 0.75,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(ignitionRingScale, {
          toValue: 1.25,
          duration: 450,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // 2. Base Forms & Facet Assembly (0.45s - 1.15s)
      Animated.parallel([
        Animated.timing(sparkOpacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(ignitionRingOpacity, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(leftWingOpacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(leftWingTranslateX, {
          toValue: 0,
          friction: 7,
          tension: 60,
          useNativeDriver: true,
        }),
        Animated.spring(leftWingTranslateY, {
          toValue: 0,
          friction: 7,
          tension: 60,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(140),
          Animated.parallel([
            Animated.timing(whiteFacetOpacity, {
              toValue: 1,
              duration: 420,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.spring(whiteFacetScale, {
              toValue: 1,
              friction: 6,
              tension: 65,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),

      // 3. Emerald Ascent (1.15s - 1.75s)
      Animated.parallel([
        Animated.timing(emeraldOpacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(emeraldTranslateX, {
          toValue: 0,
          friction: 6,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.spring(emeraldTranslateY, {
          toValue: 0,
          friction: 6,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(beamOpacity, {
            toValue: 0.9,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(beamProgress, {
            toValue: STAGE_SIZE,
            duration: 460,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(beamOpacity, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // 4. Apex Lock + VEXA FINANCE Tipografi (1.75s - 2.3s)
      Animated.parallel([
        Animated.timing(lockRedOpacity, {
          toValue: 0.55,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(lockRedScale, {
          toValue: 1.38,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(lockGreenOpacity, {
          toValue: 0.65,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(lockGreenScale, {
          toValue: 1.22,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // 5. Final Resolve (2.3s - 2.75s)
      Animated.parallel([
        Animated.timing(lockRedOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(lockGreenOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(260),
      Animated.timing(rootOpacity, {
        toValue: 0,
        duration: 320,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (onFinish) onFinish();
    });

    const t1 = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 1150);
    const t2 = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }, 1750);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <Animated.View style={[styles.screen, { opacity: rootOpacity }]}>
      <StatusBar barStyle="light-content" backgroundColor="#0D0F12" />

      {/* Arka Plan Ince Izgara Cizgileri */}
      <View style={styles.gridOverlay} pointerEvents="none">
        <View style={styles.verticalGuide} />
        <View style={styles.horizontalGuide} />
      </View>

      {/* Merkez Sahne */}
      <View style={styles.stage}>
        {/* Ignition Merkez Kivilcim */}
        <Animated.View
          style={[
            styles.ignitionDot,
            {
              opacity: sparkOpacity,
              transform: [{ scale: sparkScale }],
            },
          ]}
        />

        {/* Ignition Halkasi */}
        <Animated.View
          style={[
            styles.ring,
            {
              borderColor: '#E11D48',
              opacity: ignitionRingOpacity,
              transform: [{ scale: ignitionRingScale }],
            },
          ]}
        />

        {/* Apex Lock Cift Renkli Halkalar */}
        <Animated.View
          style={[
            styles.ring,
            {
              borderColor: '#E11D48',
              opacity: lockRedOpacity,
              transform: [{ scale: lockRedScale }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.ringInner,
            {
              borderColor: '#10B981',
              opacity: lockGreenOpacity,
              transform: [{ scale: lockGreenScale }],
            },
          ]}
        />

        {/* Katman 1: Sol Kirmizi V Kanadi (Base Form) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: leftWingOpacity,
              transform: [{ translateX: leftWingTranslateX }, { translateY: leftWingTranslateY }],
            },
          ]}
        >
          <Svg width={STAGE_SIZE} height={STAGE_SIZE} viewBox="0 0 200 200">
            <Defs>
              <LinearGradient id="crimsonGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#F43F5E" />
                <Stop offset="100%" stopColor="#BE123C" />
              </LinearGradient>
            </Defs>
            <Polygon points="44,54 74,54 102,118 88,148" fill="url(#crimsonGrad)" />
            <Polygon points="44,54 58,54 94,134 88,148" fill="#FB7185" opacity="0.45" />
          </Svg>
        </Animated.View>

        {/* Katman 2: Beyaz Geometrik Fasetler (Facet Assembly) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: whiteFacetOpacity,
              transform: [{ scale: whiteFacetScale }],
            },
          ]}
        >
          <Svg width={STAGE_SIZE} height={STAGE_SIZE} viewBox="0 0 200 200">
            <Defs>
              <LinearGradient id="silverGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#FFFFFF" />
                <Stop offset="100%" stopColor="#CBD5E1" />
              </LinearGradient>
            </Defs>
            {/* Ic Beyaz V */}
            <Polygon points="74,54 92,54 106,88 96,108" fill="url(#silverGrad)" />
            <Polygon points="96,108 114,74 128,74 104,124" fill="#F8FAFC" />
            {/* Alt Beyaz Kristal Uc */}
            <Polygon points="88,148 102,118 122,102 102,158" fill="#E2E8F0" />
            <Polygon points="102,158 122,102 136,102 110,158" fill="#94A3B8" />
          </Svg>
        </Animated.View>

        {/* Katman 3: Zumrut Yesili Yukselis Oku (Emerald Ascent) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: emeraldOpacity,
              transform: [{ translateX: emeraldTranslateX }, { translateY: emeraldTranslateY }],
            },
          ]}
        >
          <Svg width={STAGE_SIZE} height={STAGE_SIZE} viewBox="0 0 200 200">
            <Defs>
              <LinearGradient id="emeraldGrad" x1="0" y1="1" x2="1" y2="0">
                <Stop offset="0%" stopColor="#059669" />
                <Stop offset="60%" stopColor="#10B981" />
                <Stop offset="100%" stopColor="#34D399" />
              </LinearGradient>
            </Defs>
            {/* Ok Govdesi ve Basi */}
            <Polygon
              points="106,88 126,88 144,58 134,50 166,40 164,74 154,66 132,102 100,102"
              fill="url(#emeraldGrad)"
            />
            <Polygon
              points="144,58 134,50 166,40 150,62"
              fill="#6EE7B7"
              opacity="0.65"
            />
          </Svg>
        </Animated.View>

        {/* Diyagonal Isik Huzmesi */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.lightBeam,
            {
              opacity: beamOpacity,
              transform: [{ translateX: beamProgress }, { rotate: '-32deg' }],
            },
          ]}
        />
      </View>

      {/* Final Resolve Tipografi: VEXA FINANCE */}
      <Animated.View
        style={[
          styles.brandBlock,
          {
            opacity: textOpacity,
            transform: [{ translateY: textTranslateY }],
          },
        ]}
      >
        <Text style={styles.brandTitle}>VEXA</Text>
        <Text style={styles.brandSubtitle}>F I N A N C E</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0D0F12',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verticalGuide: {
    position: 'absolute',
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(148, 163, 184, 0.06)',
  },
  horizontalGuide: {
    position: 'absolute',
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.06)',
  },
  stage: {
    width: STAGE_SIZE,
    height: STAGE_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  ignitionDot: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    shadowColor: '#E11D48',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 12,
  },
  ring: {
    position: 'absolute',
    width: STAGE_SIZE * 0.82,
    height: STAGE_SIZE * 0.82,
    borderRadius: (STAGE_SIZE * 0.82) / 2,
    borderWidth: 2,
  },
  ringInner: {
    position: 'absolute',
    width: STAGE_SIZE * 0.68,
    height: STAGE_SIZE * 0.68,
    borderRadius: (STAGE_SIZE * 0.68) / 2,
    borderWidth: 1.5,
  },
  lightBeam: {
    position: 'absolute',
    width: 28,
    height: STAGE_SIZE * 1.4,
    backgroundColor: 'rgba(52, 211, 153, 0.32)',
  },
  brandBlock: {
    marginTop: -12,
    alignItems: 'center',
  },
  brandTitle: {
    color: '#F8FAFC',
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: 8,
  },
  brandSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 4,
    marginTop: 6,
  },
});
