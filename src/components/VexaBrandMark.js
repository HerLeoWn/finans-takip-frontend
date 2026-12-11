import React from 'react';
import Svg, { Polygon, Defs, LinearGradient, Stop } from 'react-native-svg';

export default function VexaBrandMark({ size = 34 }) {
  return (
    <Svg width={size} height={size} viewBox="36 34 136 130">
      <Defs>
        <LinearGradient id="brandCrimson" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#F43F5E" />
          <Stop offset="100%" stopColor="#BE123C" />
        </LinearGradient>
        <LinearGradient id="brandSilver" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#CBD5E1" />
        </LinearGradient>
        <LinearGradient id="brandEmerald" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0%" stopColor="#059669" />
          <Stop offset="55%" stopColor="#00B87C" />
          <Stop offset="100%" stopColor="#34D399" />
        </LinearGradient>
      </Defs>
      {/* Sol Kizil Kanat */}
      <Polygon points="44,54 74,54 102,118 88,148" fill="url(#brandCrimson)" />
      <Polygon points="44,54 58,54 94,134 88,148" fill="#FB7185" opacity="0.45" />
      {/* Beyaz Kristal Fasetler */}
      <Polygon points="74,54 92,54 106,88 96,108" fill="url(#brandSilver)" />
      <Polygon points="96,108 114,74 128,74 104,124" fill="#F8FAFC" />
      <Polygon points="88,148 102,118 122,102 102,158" fill="#E2E8F0" />
      <Polygon points="102,158 122,102 136,102 110,158" fill="#94A3B8" />
      {/* Zumrut Yesili Yukselis Oku */}
      <Polygon
        points="106,88 126,88 144,58 134,50 166,40 164,74 154,66 132,102 100,102"
        fill="url(#brandEmerald)"
      />
      <Polygon points="144,58 134,50 166,40 150,62" fill="#6EE7B7" opacity="0.65" />
    </Svg>
  );
}
