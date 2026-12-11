import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import VexaLogo from './VexaLogo';

export default function BackendPulseLoader({ statusText = 'VEXA senkronize ediliyor...' }) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0.65)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.65, duration: 750, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Animated.View style={{ opacity: pulse, transform: [{ scale: pulse }] }}>
        <VexaLogo size={72} showWordmark={true} />
      </Animated.View>
      <Text style={[styles.text, { color: colors.textSecondary }]}>{statusText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { fontSize: 13, fontWeight: '600', marginTop: 18, textAlign: 'center' },
});
