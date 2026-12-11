import React from 'react';
import { View, Image } from 'react-native';

export default function VexaLogo({ size = 40 }) {
  return (
    <View
      style={{
        width: size + 4,
        height: size + 4,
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
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    </View>
  );
}
