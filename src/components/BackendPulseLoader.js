import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, StyleSheet, Easing } from 'react-native';
import Svg, { Polygon, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

export default function BackendPulseLoader({ statusText = 'Veriler yükleniyor...' }) {
  const { colors, isDark } = useTheme();
  const [dynamicHint, setDynamicHint] = useState(statusText);

  const pulseScale = useRef(new Animated.Value(0.94)).current;
  const ring1Scale = useRef(new Animated.Value(0.75)).current;
  const ring1Opacity = useRef(new Animated.Value(0.65)).current;
  const ring2Scale = useRef(new Animated.Value(0.75)).current;
  const ring2Opacity = useRef(new Animated.Value(0.65)).current;
  const arrowY = useRef(new Animated.Value(0)).current;
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    setDynamicHint(statusText);

    const slowTimer1 = setTimeout(() => {
      setDynamicHint('Sunucu uyandırılıyor, lütfen bekleyin...');
    }, 2500);

    const slowTimer2 = setTimeout(() => {
      setDynamicHint('Bağlantı kuruluyor, neredeyse hazır...');
    }, 6500);

    const logoBreath = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, {
          toValue: 1.05,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseScale, {
          toValue: 0.94,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const emeraldFloat = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowY, {
          toValue: -4,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(arrowY, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const crimsonWave = Animated.loop(
      Animated.parallel([
        Animated.timing(ring1Scale, {
          toValue: 1.45,
          duration: 1700,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ring1Opacity, {
          toValue: 0,
          duration: 1700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    const emeraldWave = Animated.loop(
      Animated.sequence([
        Animated.delay(550),
        Animated.parallel([
          Animated.timing(ring2Scale, {
            toValue: 1.38,
            duration: 1500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(ring2Opacity, {
            toValue: 0,
            duration: 1500,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    const dotsAnim = Animated.loop(
      Animated.stagger(220, [
        Animated.sequence([
          Animated.timing(dot1, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.timing(dot1, { toValue: 0.3, duration: 350, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(dot2, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 0.3, duration: 350, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(dot3, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 0.3, duration: 350, useNativeDriver: true }),
        ]),
      ])
    );

    logoBreath.start();
    emeraldFloat.start();
    crimsonWave.start();
    emeraldWave.start();
    dotsAnim.start();

    return () => {
      clearTimeout(slowTimer1);
      clearTimeout(slowTimer2);
      logoBreath.stop();
      emeraldFloat.stop();
      crimsonWave.stop();
      emeraldWave.stop();
      dotsAnim.stop();
    };
  }, [statusText]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.emblemStage}>
        {/* Kizil Enerji Halkasi */}
        <Animated.View
          style={[
            styles.waveRing,
            {
              borderColor: '#E11D48',
              opacity: ring1Opacity,
              transform: [{ scale: ring1Scale }],
            },
          ]}
        />
        {/* Zumrut Enerji Halkasi */}
        <Animated.View
          style={[
            styles.waveRing,
            {
              borderColor: '#00B87C',
              opacity: ring2Opacity,
              transform: [{ scale: ring2Scale }],
            },
          ]}
        />

        {/* Nefes Alan VEXA Faset Logosu */}
        <Animated.View style={{ transform: [{ scale: pulseScale }] }}>
          <Svg width={128} height={128} viewBox="0 0 200 200">
            <Defs>
              <LinearGradient id="loaderCrimson" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#E11D48" />
                <Stop offset="100%" stopColor="#BE123C" />
              </LinearGradient>
              <LinearGradient id="loaderSilver" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor={isDark ? '#FFFFFF' : '#334155'} />
                <Stop offset="100%" stopColor={isDark ? '#CBD5E1' : '#64748B'} />
              </LinearGradient>
            </Defs>
            <Polygon points="44,54 74,54 102,118 88,148" fill="url(#loaderCrimson)" />
            <Polygon points="74,54 92,54 106,88 96,108" fill="url(#loaderSilver)" />
            <Polygon points="96,108 114,74 128,74 104,124" fill={isDark ? '#F8FAFC' : '#1E293B'} />
            <Polygon points="88,148 102,118 122,102 102,158" fill={isDark ? '#E2E8F0' : '#475569'} />
            <Polygon points="102,158 122,102 136,102 110,158" fill="#94A3B8" />
          </Svg>
        </Animated.View>

        {/* Yukari Suzulen Zumrut Ok */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.centerOverlay,
            { transform: [{ scale: pulseScale }, { translateY: arrowY }] },
          ]}
        >
          <Svg width={128} height={128} viewBox="0 0 200 200">
            <Defs>
              <LinearGradient id="loaderEmerald" x1="0" y1="1" x2="1" y2="0">
                <Stop offset="0%" stopColor="#059669" />
                <Stop offset="60%" stopColor="#00B87C" />
                <Stop offset="100%" stopColor="#34D399" />
              </LinearGradient>
            </Defs>
            <Polygon
              points="106,88 126,88 144,58 134,50 166,40 164,74 154,66 132,102 100,102"
              fill="url(#loaderEmerald)"
            />
          </Svg>
        </Animated.View>
      </View>

      {/* Durum Metni ve Bekleme Noktalari */}
      <Text style={[styles.brandLabel, { color: colors.textPrimary }]}>VEXA</Text>
      <Text style={[styles.statusLabel, { color: colors.textSecondary }]}>{dynamicHint}</Text>

      <View style={styles.dotsRow}>
        <Animated.View style={[styles.dot, { backgroundColor: '#E11D48', opacity: dot1 }]} />
        <Animated.View style={[styles.dot, { backgroundColor: '#F8FAFC', opacity: dot2 }]} />
        <Animated.View style={[styles.dot, { backgroundColor: '#00B87C', opacity: dot3 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  emblemStage: {
    width: 150,
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  centerOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  waveRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
  },
  brandLabel: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 5,
    marginBottom: 8,
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 14,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
