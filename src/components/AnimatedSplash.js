import React, { useEffect, useRef } from 'react';
import { Image, Animated, StyleSheet, Easing, Dimensions, StatusBar } from 'react-native';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const LOGO_SIZE = Math.min(width * 0.76, 310);

export default function AnimatedSplash({ onFinish }) {
  const finishedRef = useRef(false);

  const finishSafely = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (onFinish) onFinish();
  };

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.86)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const safetyTimer = setTimeout(finishSafely, 2400);

    const anim = Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 650,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 750,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(850),
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 380,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    anim.start(() => finishSafely());

    const h1 = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 550);

    return () => {
      clearTimeout(safetyTimer);
      clearTimeout(h1);
      anim.stop();
    };
  }, []);

  return (
    <Animated.View style={[styles.screen, { opacity: screenOpacity }]}>
      <StatusBar barStyle="light-content" backgroundColor="#0C0E11" />
      <Animated.Image
        source={require('../../assets/icon.png')}
        style={[
          styles.logo,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
        resizeMode="contain"
      />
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
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
});
