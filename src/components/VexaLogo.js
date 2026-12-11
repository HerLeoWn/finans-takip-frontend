import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Circle, Path } from 'react-native-svg';

export default function VexaLogo({ size = 76, showWordmark = true }) {
  return (
    <View style={styles.wrap}>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Rect x="24" y="16" width="72" height="88" rx="14" fill="#E11D48" />
        <Path
          d="M36 16 H84 C91 16 96 21 96 28 V28 H36 C31 28 28 25 28 22 C28 18.5 31 16 36 16 Z"
          fill="#0C0E11"
        />
        <Rect x="36" y="16" width="5" height="88" fill="#0C0E11" />
        <Circle cx="65" cy="62" r="21" fill="#14181E" />
        <Circle cx="65" cy="62" r="15" stroke="#E11D48" strokeWidth="2.5" fill="none" />
        <Circle cx="65" cy="59" r="3.8" fill="#E11D48" />
        <Path d="M63 61 L67 61 L68.5 70 L61.5 70 Z" fill="#E11D48" />
      </Svg>
      {showWordmark && <Text style={styles.wordmark}>Vexa</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  wordmark: {
    color: '#E11D48',
    fontSize: 38,
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: 1,
    marginTop: 6,
  },
});
