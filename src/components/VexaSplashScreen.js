import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Dimensions, StatusBar, Easing } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const BG_MATCH = '#0C1013';

export default function VexaSplashScreen({ onFinish }) {
  const finishedRef = useRef(false);
  const fadeOut = useRef(new Animated.Value(1)).current;

  const finishSafely = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    Animated.timing(fadeOut, {
      toValue: 0,
      duration: 300,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      if (onFinish) onFinish();
    });
  };

  const player = useVideoPlayer(require('../../assets/vexa-intro.mp4'), (p) => {
    p.loop = false;
    p.muted = true;
    p.play();
  });

  useEffect(() => {
    const statusSub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') {
        player.play();
      }
    });

    const endSub = player.addListener('playToEnd', () => {
      finishSafely();
    });

    const kickTimer = setTimeout(() => {
      try {
        player.play();
      } catch (e) {}
    }, 80);

    const safetyTimer = setTimeout(finishSafely, 3600);

    const hapticTimer = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }, 2000);

    return () => {
      statusSub.remove();
      endSub.remove();
      clearTimeout(kickTimer);
      clearTimeout(safetyTimer);
      clearTimeout(hapticTimer);
    };
  }, [player]);

  return (
    <Animated.View style={[styles.container, { opacity: fadeOut }]}>
      <StatusBar barStyle="light-content" backgroundColor={BG_MATCH} />

      <View style={styles.videoWrapper}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          surfaceType="textureView"
          nativeControls={false}
        />

        {/* Ust ve alt kenar cizgisini tamamen eriten yumusak gecis perdesi */}
        <Svg
          pointerEvents="none"
          width={width}
          height={width}
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <LinearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={BG_MATCH} stopOpacity="1" />
              <Stop offset="100%" stopColor={BG_MATCH} stopOpacity="0" />
            </LinearGradient>
            <LinearGradient id="bottomFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={BG_MATCH} stopOpacity="0" />
              <Stop offset="100%" stopColor={BG_MATCH} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={width} height={36} fill="url(#topFade)" />
          <Rect x="0" y={width - 36} width={width} height={36} fill="url(#bottomFade)" />
        </Svg>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_MATCH,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoWrapper: {
    width: width,
    height: width,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: BG_MATCH,
  },
  video: {
    width: width * 1.15,
    height: width * 1.15,
    backgroundColor: BG_MATCH,
  },
});
