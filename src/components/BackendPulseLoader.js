import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, StyleSheet, Easing } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export default function BackendPulseLoader({ statusText = 'Veriler yükleniyor...' }) {
  const { colors } = useTheme();
  const [dynamicHint, setDynamicHint] = useState(statusText);

  const breathScale = useRef(new Animated.Value(0.95)).current;
  const breathOpacity = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    setDynamicHint(statusText);

    const t1 = setTimeout(() => {
      setDynamicHint('Sunucu uyandırılıyor, lütfen bekleyin...');
    }, 2500);

    const t2 = setTimeout(() => {
      setDynamicHint('Bağlantı kuruluyor, neredeyse hazır...');
    }, 6500);

    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(breathScale, {
            toValue: 1.03,
            duration: 950,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(breathOpacity, {
            toValue: 1,
            duration: 950,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(breathScale, {
            toValue: 0.95,
            duration: 950,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(breathOpacity, {
            toValue: 0.85,
            duration: 950,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    loop.start();

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      loop.stop();
    };
  }, [statusText]);

  return (
    <View style={[styles.container, { backgroundColor: '#0C0E11' }]}>
      <Animated.Image
        source={require('../../assets/icon.png')}
        style={[
          styles.logoImg,
          {
            opacity: breathOpacity,
            transform: [{ scale: breathScale }],
          },
        ]}
        resizeMode="contain"
      />
      <Text style={[styles.statusText, { color: colors.textSecondary }]}>{dynamicHint}</Text>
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
  logoImg: {
    width: 190,
    height: 190,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
