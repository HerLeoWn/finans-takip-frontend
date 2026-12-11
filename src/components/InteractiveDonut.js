import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';

const SLICE_COLORS = ['#E11D48', '#00B87C', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899'];

export default function InteractiveDonut({ data = [], totalAmount = 0 }) {
  const { colors } = useTheme();
  const [selectedIndex, setSelectedIndex] = useState(null);

  if (!data || data.length === 0 || totalAmount <= 0) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          Bu ay henüz harcama kaydı bulunmuyor.
        </Text>
      </View>
    );
  }

  const size = 164;
  const strokeWidth = 19;
  const sliceGap = data.length > 1 ? 2.5 : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const activeItem = selectedIndex !== null ? data[selectedIndex] : null;
  const activePercent = activeItem ? Math.round((activeItem.total / totalAmount) * 100) : 100;

  let cumulative = 0;

  return (
    <View style={styles.row}>
      <View style={styles.chartBox}>
        <Svg width={size} height={size}>
          <G transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            {data.map((item, idx) => {
              const ratio = item.total / totalAmount;
              const segLen = Math.max(ratio * circumference - sliceGap, 1);
              const dash = `${segLen} ${circumference}`;
              const offset = -cumulative * circumference;
              cumulative += ratio;
              const isSelected = selectedIndex === idx;

              return (
                <Circle
                  key={item.category}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={SLICE_COLORS[idx % SLICE_COLORS.length]}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dash}
                  strokeDashoffset={offset}
                  fill="transparent"
                  opacity={selectedIndex === null || isSelected ? 1 : 0.28}
                />
              );
            })}
          </G>
        </Svg>
        <TouchableOpacity
          style={styles.centerOverlay}
          onPress={() => {
            Haptics.selectionAsync();
            setSelectedIndex(null);
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: '800', color: colors.primary }} numberOfLines={1}>
            {activeItem ? activeItem.category : 'TOPLAM'}
          </Text>
          <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary, marginTop: 2 }}>
            {Number(activeItem ? activeItem.total : totalAmount).toLocaleString('tr-TR')} ₺
          </Text>
          <Text style={{ fontSize: 10, color: colors.textMuted }}>%{activePercent}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.legendCol}>
        {data.map((item, idx) => {
          const pct = Math.round((item.total / totalAmount) * 100);
          const isSelected = selectedIndex === idx;
          const color = SLICE_COLORS[idx % SLICE_COLORS.length];
          return (
            <TouchableOpacity
              key={item.category}
              style={[
                styles.legendItem,
                {
                  backgroundColor: isSelected ? colors.surfaceAlt : colors.background,
                  borderColor: isSelected ? color : colors.border,
                },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setSelectedIndex(isSelected ? null : idx);
              }}
            >
              <View style={[styles.dot, { backgroundColor: color }]} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                  {item.category}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                  %{pct} • {Number(item.total).toLocaleString('tr-TR')} ₺
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyWrap: { paddingVertical: 18, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chartBox: { width: 164, height: 164, alignItems: 'center', justifyContent: 'center' },
  centerOverlay: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  legendCol: { flex: 1, gap: 6 },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
