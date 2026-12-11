import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Dimensions, Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

const { width } = Dimensions.get('window');
const LOGO_SIZE = Math.min(width * 0.72, 290);

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Constants.appOwnership === 'expo';

export default function AnimatedSplash({ onFinish }) {
  const finishedRef = useRef(false);
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  const done = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (onFinish) onFinish();
  };

  useEffect(() => {
    // Expo Go icinde bekleme yapmadan hemen gec
    if (isExpoGo) {
      done();
      return;
    }

    const hardStop = setTimeout(done, 1900);

    Animated.parallel([
      Animated.timing(scale, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(1100),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => done());

    return () => clearTimeout(hardStop);
  }, []);

  if (isExpoGo) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.overlay, { opacity }]}>
      <Animated.Image
        source={require('../../assets/icon.png')}
        style={[styles.logo, { transform: [{ scale }] }]}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0C0E11',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
});
