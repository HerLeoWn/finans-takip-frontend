import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Easing, Dimensions, StatusBar } from 'react-native';
import Svg, { Path, Polygon, Circle, Defs, LinearGradient, Stop, G } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const { width } = Dimensions.get('window');
const STAGE_SIZE = Math.min(width * 0.72, 280);

export default function VexaSplashScreen({ onFinish }) {
  const finishedRef = useRef(false);

  const finishSafely = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (onFinish) onFinish();
  };

  // 1. 0.0s - Ignition (Merkez beyaz/camgobegi kivilcim + ic ice dalgalar)
  const sparkOpacity = useRef(new Animated.Value(0)).current;
  const sparkScale = useRef(new Animated.Value(0.15)).current;
  const cyanWaveScale = useRef(new Animated.Value(0.2)).current;
  const cyanWaveOpacity = useRef(new Animated.Value(0)).current;
  const redWaveScale = useRef(new Animated.Value(0.15)).current;
  const redWaveOpacity = useRef(new Animated.Value(0)).current;

  // 2. 0.4s - Base Forms (Sol ustten asagi akan kirmizi V wireframe strokeDashoffset)
  const vWireOffset = useRef(new Animated.Value(340)).current;
  const vWireOpacity = useRef(new Animated.Value(0)).current;

  // 3. 0.8s - Facet Assembly (3D Kirmizi + Metalik Gumus/Beyaz Kristal Fasetler)
  const crimsonFacetOpacity = useRef(new Animated.Value(0)).current;
  const crimsonFacetScale = useRef(new Animated.Value(0.88)).current;
  const silverFacetOpacity = useRef(new Animated.Value(0)).current;
  const silverFacetScale = useRef(new Animated.Value(0.88)).current;
  const facetSheenOpacity = useRef(new Animated.Value(0)).current;

  // 4. 1.2s - Emerald Ascent (Alt merkezden sag uste enerji cizgisi + 3D yesil ok)
  const emeraldLineOffset = useRef(new Animated.Value(220)).current;
  const emeraldLineOpacity = useRef(new Animated.Value(0)).current;
  const emeraldArrowOpacity = useRef(new Animated.Value(0)).current;
  const emeraldArrowTranslateX = useRef(new Animated.Value(-14)).current;
  const emeraldArrowTranslateY = useRef(new Animated.Value(16)).current;

  // 5. 1.6s - Apex Lock (Cift renkli shockwave + logo 1.06 -> 1.0 pulse)
  const lockCyanScale = useRef(new Animated.Value(0.72)).current;
  const lockCyanOpacity = useRef(new Animated.Value(0)).current;
  const lockCrimsonScale = useRef(new Animated.Value(0.72)).current;
  const lockCrimsonOpacity = useRef(new Animated.Value(0)).current;
  const logoPulseScale = useRef(new Animated.Value(1)).current;

  // 6. 2.0s - Final Resolve (VEXA FINANCE tipografi + 500ms bekleme + fade-out)
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(12)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const safetyTimer = setTimeout(finishSafely, 3100);

    const sequence = Animated.sequence([
      // ASAMA 1: 0.0s - Ignition (0ms -> 400ms)
      Animated.parallel([
        Animated.timing(sparkOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(sparkScale, {
          toValue: 1.4,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cyanWaveOpacity, {
          toValue: 0.8,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(cyanWaveScale, {
          toValue: 1.25,
          duration: 420,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(redWaveOpacity, {
          toValue: 0.65,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(redWaveScale, {
          toValue: 0.95,
          duration: 420,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // ASAMA 2: 0.4s - Base Forms (400ms -> 800ms)
      Animated.parallel([
        Animated.timing(sparkOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(cyanWaveOpacity, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(redWaveOpacity, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(vWireOpacity, {
          toValue: 1,
          duration: 120,
          useNativeDriver: false,
        }),
        Animated.timing(vWireOffset, {
          toValue: 0,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
      ]),

      // ASAMA 3: 0.8s - Facet Assembly (800ms -> 1200ms)
      Animated.parallel([
        Animated.timing(crimsonFacetOpacity, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(crimsonFacetScale, {
          toValue: 1,
          duration: 360,
          easing: Easing.out(Easing.back(1.15)),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(90),
          Animated.parallel([
            Animated.timing(silverFacetOpacity, {
              toValue: 1,
              duration: 310,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(silverFacetScale, {
              toValue: 1,
              duration: 340,
              easing: Easing.out(Easing.back(1.15)),
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(facetSheenOpacity, {
                toValue: 0.85,
                duration: 150,
                useNativeDriver: true,
              }),
              Animated.timing(facetSheenOpacity, {
                toValue: 0.25,
                duration: 220,
                useNativeDriver: true,
              }),
            ]),
          ]),
        ]),
        Animated.timing(vWireOpacity, {
          toValue: 0.25,
          duration: 350,
          useNativeDriver: false,
        }),
      ]),

      // ASAMA 4: 1.2s - Emerald Ascent (1200ms -> 1600ms)
      Animated.parallel([
        Animated.timing(emeraldLineOpacity, {
          toValue: 1,
          duration: 100,
          useNativeDriver: false,
        }),
        Animated.timing(emeraldLineOffset, {
          toValue: 0,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.sequence([
          Animated.delay(110),
          Animated.parallel([
            Animated.timing(emeraldArrowOpacity, {
              toValue: 1,
              duration: 290,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(emeraldArrowTranslateX, {
              toValue: 0,
              duration: 310,
              easing: Easing.out(Easing.back(1.2)),
              useNativeDriver: true,
            }),
            Animated.timing(emeraldArrowTranslateY, {
              toValue: 0,
              duration: 310,
              easing: Easing.out(Easing.back(1.2)),
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),

      // ASAMA 5: 1.6s - Apex Lock (1600ms -> 2000ms)
      Animated.parallel([
        Animated.timing(emeraldLineOpacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: false,
        }),
        Animated.timing(vWireOpacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: false,
        }),
        Animated.timing(lockCyanOpacity, {
          toValue: 0.75,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(lockCyanScale, {
          toValue: 1.28,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(lockCrimsonOpacity, {
          toValue: 0.65,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(lockCrimsonScale, {
          toValue: 1.15,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        // Logo pulse: 1.0 -> 1.06 -> 1.0
        Animated.sequence([
          Animated.timing(logoPulseScale, {
            toValue: 1.06,
            duration: 180,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(logoPulseScale, {
            toValue: 1.0,
            duration: 220,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ]),

      // ASAMA 6: 2.0s - Final Resolve (Tipografi fade-in + 500ms bekleme + fade-out)
      Animated.parallel([
        Animated.timing(lockCyanOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(lockCrimsonOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(500),
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 320,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    sequence.start(() => finishSafely());

    const h1 = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 820);
    const h2 = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }, 1600);

    return () => {
      clearTimeout(safetyTimer);
      clearTimeout(h1);
      clearTimeout(h2);
      sequence.stop();
    };
  }, []);

  return (
    <Animated.View pointerEvents="auto" style={[styles.container, { opacity: screenOpacity }]}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0D11" />

      <View style={styles.stage}>
        {/* 1. Ignition: Merkez Camgobegi/Beyaz Lens Parlamasi & Dalgalar */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ignitionSpark,
            {
              opacity: sparkOpacity,
              transform: [{ scale: sparkScale }],
            },
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveRing,
            {
              borderColor: '#22D3EE',
              opacity: cyanWaveOpacity,
              transform: [{ scale: cyanWaveScale }],
            },
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveRingInner,
            {
              borderColor: '#F43F5E',
              opacity: redWaveOpacity,
              transform: [{ scale: redWaveScale }],
            },
          ]}
        />

        {/* 5. Apex Lock: Zumrut & Kizil Cift Renkli Shockwave Halkalari */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveRing,
            {
              borderColor: '#10B981',
              borderWidth: 2,
              opacity: lockCyanOpacity,
              transform: [{ scale: lockCyanScale }],
            },
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveRingInner,
            {
              borderColor: '#E11D48',
              borderWidth: 1.5,
              opacity: lockCrimsonOpacity,
              transform: [{ scale: lockCrimsonScale }],
            },
          ]}
        />

        {/* Logo Ana Sahne (Pulse Scale 1.06 -> 1.0) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ scale: logoPulseScale }] },
          ]}
        >
          {/* Katman A: Wireframe & Enerji Cizgileri (strokeDashoffset) */}
          <Svg width={STAGE_SIZE} height={STAGE_SIZE} viewBox="0 0 220 220" style={StyleSheet.absoluteFill}>
            {/* 0.4s Kirmizi V Wireframe */}
            <AnimatedPath
              d="M 46 58 L 80 58 L 106 118 L 132 68 L 148 68 L 106 164 L 90 164 Z"
              fill="none"
              stroke="#F43F5E"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeDasharray="340"
              strokeDashoffset={vWireOffset}
              opacity={vWireOpacity}
            />
            {/* 1.2s Alt merkezden sag uste firlayan zumrut enerji cizgisi */}
            <AnimatedPath
              d="M 102 126 L 122 98 L 146 98 L 168 62 L 184 44"
              fill="none"
              stroke="#34D399"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="220"
              strokeDashoffset={emeraldLineOffset}
              opacity={emeraldLineOpacity}
            />
          </Svg>

          {/* Katman B: 0.8s Sol Kol 3D Kirmizi Kristal Fasetler */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: crimsonFacetOpacity,
                transform: [{ scale: crimsonFacetScale }],
              },
            ]}
          >
            <Svg width={STAGE_SIZE} height={STAGE_SIZE} viewBox="0 0 220 220">
              <Defs>
                <LinearGradient id="redTop" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#FB7185" />
                  <Stop offset="100%" stopColor="#E11D48" />
                </LinearGradient>
                <LinearGradient id="redMid" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#E11D48" />
                  <Stop offset="100%" stopColor="#9F1239" />
                </LinearGradient>
              </Defs>
              {/* Ust parlak faset */}
              <Polygon points="46,58 80,58 68,84" fill="url(#redTop)" />
              {/* Orta ana govde faseti */}
              <Polygon points="46,58 68,84 96,144 88,162" fill="url(#redMid)" />
              {/* Ic golgeli faset */}
              <Polygon points="80,58 106,118 96,144 68,84" fill="#BE123C" />
              {/* Kenar isik kesiti */}
              <Polygon points="46,58 55,58 92,152 88,162" fill="#FDA4AF" opacity="0.45" />
            </Svg>
          </Animated.View>

          {/* Katman C: 0.8s Alt Kivrim ve Ic Orta Metalik Gumus/Beyaz Kristal Fasetler */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: silverFacetOpacity,
                transform: [{ scale: silverFacetScale }],
              },
            ]}
          >
            <Svg width={STAGE_SIZE} height={STAGE_SIZE} viewBox="0 0 220 220">
              <Defs>
                <LinearGradient id="silverBright" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#FFFFFF" />
                  <Stop offset="100%" stopColor="#E2E8F0" />
                </LinearGradient>
                <LinearGradient id="silverShade" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#CBD5E1" />
                  <Stop offset="100%" stopColor="#94A3B8" />
                </LinearGradient>
              </Defs>
              {/* Ic V beyaz kolu */}
              <Polygon points="80,58 98,58 112,92 106,118" fill="url(#silverBright)" />
              <Polygon points="98,58 112,92 102,96" fill="#94A3B8" opacity="0.6" />
              {/* Orta yukari cikan kucuk kristal elmas */}
              <Polygon points="124,58 142,58 134,76 116,76" fill="#FFFFFF" />
              <Polygon points="134,76 142,58 148,68 134,82" fill="#94A3B8" />
              {/* Alt V kivrimi (cok fasetli metalik beyaz/gumus) */}
              <Polygon points="88,162 96,144 114,132 106,164" fill="url(#silverBright)" />
              <Polygon points="106,164 114,132 134,114 118,164" fill="url(#silverShade)" />
              <Polygon points="114,132 134,114 148,114 128,142" fill="#F8FAFC" />
              <Polygon points="96,144 106,118 114,132" fill="#FDA4AF" opacity="0.35" />
            </Svg>
          </Animated.View>

          {/* Katman D: 1.2s Sag Ust 3D Zumrut Yesili Yukselis Oku */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: emeraldArrowOpacity,
                transform: [
                  { translateX: emeraldArrowTranslateX },
                  { translateY: emeraldArrowTranslateY },
                ],
              },
            ]}
          >
            <Svg width={STAGE_SIZE} height={STAGE_SIZE} viewBox="0 0 220 220">
              <Defs>
                <LinearGradient id="emeraldLight" x1="0" y1="1" x2="1" y2="0">
                  <Stop offset="0%" stopColor="#10B981" />
                  <Stop offset="100%" stopColor="#6EE7B7" />
                </LinearGradient>
                <LinearGradient id="emeraldDeep" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#059669" />
                  <Stop offset="100%" stopColor="#047857" />
                </LinearGradient>
              </Defs>
              {/* Ok yatay-diyagonal govde ust faset */}
              <Polygon points="114,96 140,96 164,62 152,54 146,84 118,84" fill="url(#emeraldLight)" />
              {/* Ok govde alt 3D golge faset */}
              <Polygon points="114,96 140,96 146,108 110,108" fill="url(#emeraldDeep)" />
              <Polygon points="140,96 164,62 174,70 146,108" fill="#059669" />
              {/* Ok basi sol/ust parlak yuzey */}
              <Polygon points="146,52 186,40 166,64" fill="#6EE7B7" />
              {/* Ok basi sag/alt 3D yuzey */}
              <Polygon points="186,40 184,82 166,64" fill="#10B981" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </View>

      {/* 6. 2.0s - Final Resolve: VEXA FINANCE Tipografi */}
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
        <Text style={styles.brandSubtitle}>FINANCE</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0B0D11',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  stage: {
    width: STAGE_SIZE,
    height: STAGE_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ignitionSpark: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    shadowColor: '#22D3EE',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 22,
    elevation: 14,
  },
  waveRing: {
    position: 'absolute',
    width: STAGE_SIZE * 0.84,
    height: STAGE_SIZE * 0.84,
    borderRadius: (STAGE_SIZE * 0.84) / 2,
    borderWidth: 1.5,
  },
  waveRingInner: {
    position: 'absolute',
    width: STAGE_SIZE * 0.66,
    height: STAGE_SIZE * 0.66,
    borderRadius: (STAGE_SIZE * 0.66) / 2,
    borderWidth: 1.5,
  },
  brandBlock: {
    marginTop: -6,
    alignItems: 'center',
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: 9,
  },
  brandSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 6.5,
    marginTop: 6,
  },
});
