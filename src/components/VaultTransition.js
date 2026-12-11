import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Modal } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LockOpen } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';

let hasPlayedInSession = false;

export default function VaultTransition({ onFinish }) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(!hasPlayedInSession);
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (hasPlayedInSession) {
      onFinish?.();
      return;
    }
    hasPlayedInSession = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }),
      Animated.delay(360),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
      onFinish?.();
    });
  }, []);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <Animated.View style={[styles.overlay, { backgroundColor: '#0C0E11', opacity }]}>
        <Animated.View style={[styles.box, { transform: [{ scale }] }]}>
          <View style={[styles.iconCircle, { borderColor: colors.primary, backgroundColor: '#14181E' }]}>
            <LockOpen size={30} color={colors.primary} />
          </View>
          <Text style={styles.title}>VEXA VAULT</Text>
          <Text style={styles.sub}>Portföy ve Piyasa İstihbaratı Açılıyor</Text>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  box: { alignItems: 'center', gap: 12 },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { color: '#F8FAFC', fontSize: 16, fontWeight: '800', letterSpacing: 3.5 },
  sub: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
});
