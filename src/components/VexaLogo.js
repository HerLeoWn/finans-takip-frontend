import React from 'react';
import { View, Image } from 'react-native';

export default function VexaLogo({ size = 38 }) {
  return (
    <View
      style={{
        width: size + 6,
        height: size + 6,
        borderRadius: 12,
        backgroundColor: '#0C0E11',
        borderWidth: 1,
        borderColor: '#252B36',
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Image
        source={require('../../assets/icon.png')}
        style={{
          width: (size + 6) * 1.95,
          height: (size + 6) * 1.95,
          transform: [{ translateY: (size + 6) * 0.16 }],
        }}
        resizeMode="cover"
      />
    </View>
  );
}
