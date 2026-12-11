import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Image, Animated, StyleSheet, Easing } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export default function BackendPulseLoader({ statusText = 'Veriler yükleniyor...' }) {
  const { colors } = useTheme();
  const [dynamicHint, setDynamicHint] = useState(statusText);

  const breathScale = useRef(new Animated.Value(0.95)).current;
  const ringRedScale = useRef(new Animated.Value(0.8)).current;
  const ringRedOpacity = useRef(new Animated.Value(0.6)).current;
  const ringGreenScale = useRef(new Animated.Value(0.8)).current;
  const ringGreenOpacity = useRef(new Animated.Value(0.6)).current;
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    setDynamicHint(statusText);

    const t1 = setTimeout(() => {
      setDynamicHint('Sunucu uyandırılıyor, lütfen bekleyin...');
    }, 2500);

    const t2 = setTimeout(() => {
      setDynamicHint('Bağlantı kuruluyor, neredeyse hazır...');
    }, 6500);

    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathScale, {
          toValue: 1.04,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breathScale, {
          toValue: 0.95,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const redWave = Animated.loop(
      Animated.parallel([
        Animated.timing(ringRedScale, {
          toValue: 1.38,
          duration: 1800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ringRedOpacity, {
          toValue: 0,
          duration: 1800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    const greenWave = Animated.loop(
      Animated.sequence([
        Animated.delay(550),
        Animated.parallel([
          Animated.timing(ringGreenScale, {
            toValue: 1.3,
            duration: 1600,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(ringGreenOpacity, {
            toValue: 0,
            duration: 1600,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    const dotsLoop = Animated.loop(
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

    breathLoop.start();
    redWave.start();
    greenWave.start();
    dotsLoop.start();

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      breathLoop.stop();
      redWave.stop();
      greenWave.stop();
      dotsLoop.stop();
    };
  }, [statusText]);

  return (
    <View style={[styles.container, { backgroundColor: '#0C0E11' }]}>
      <View style={styles.stage}>
        <Animated.View
          style={[
            styles.ring,
            {
              borderColor: '#E11D48',
              opacity: ringRedOpacity,
              transform: [{ scale: ringRedScale }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.ring,
            {
              borderColor: '#00B87C',
              opacity: ringGreenOpacity,
              transform: [{ scale: ringGreenScale }],
            },
          ]}
        />
        <Animated.View style={[styles.logoBox, { transform: [{ scale: breathScale }] }]}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logoImg}
            resizeMode="contain"
          />
        </Animated.View>
      </View>

      <Text style={[styles.statusText, { color: colors.textSecondary }]}>{dynamicHint}</Text>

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
  stage: {
    width: 190,
    height: 190,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  ring: {
    position: 'absolute',
    width: 155,
    height: 155,
    borderRadius: 78,
    borderWidth: 1.5,
  },
  logoBox: {
    width: 168,
    height: 168,
    borderRadius: 28,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImg: {
    width: 168,
    height: 168,
  },
  statusText: {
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
