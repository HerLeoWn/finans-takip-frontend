import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Dimensions, StatusBar, Easing } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const VIDEO_SIZE = Math.min(width * 0.92, 400);

export default function VexaSplashScreen({ onFinish }) {
  const finishedRef = useRef(false);
  const fadeOut = useRef(new Animated.Value(1)).current;

  const finishSafely = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    Animated.timing(fadeOut, {
      toValue: 0,
      duration: 320,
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
    // 3.04 saniyelik video tamamlandiginda yumusak gecis yap
    const subscription = player.addListener('playToEnd', () => {
      finishSafely();
    });

    // Herhangi bir duruma karsi 3.6sn maksimum guvenlik suresi
    const safetyTimer = setTimeout(finishSafely, 3600);

    // 2.0s Apex Lock aninda hafif dokunsal titresim
    const hapticTimer = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }, 2000);

    return () => {
      subscription.remove();
      clearTimeout(safetyTimer);
      clearTimeout(hapticTimer);
    };
  }, [player]);

  return (
    <Animated.View pointerEvents="auto" style={[styles.container, { opacity: fadeOut }]}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0D11" />

      <View style={styles.videoFrame}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="contain"
          nativeControls={false}
        />

        {/* Sol ust 'AI' ve sag alt 'KlingAI 4.0' filigranlarini saf #0B0D11 ile gizleyen maskeler */}
        <View pointerEvents="none" style={styles.topLeftMask} />
        <View pointerEvents="none" style={styles.bottomRightMask} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0B0D11',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  videoFrame: {
    width: VIDEO_SIZE,
    height: VIDEO_SIZE,
    backgroundColor: '#0B0D11',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  video: {
    width: VIDEO_SIZE,
    height: VIDEO_SIZE,
    backgroundColor: '#0B0D11',
  },
  topLeftMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 64,
    height: 52,
    backgroundColor: '#0B0D11',
  },
  bottomRightMask: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 145,
    height: 46,
    backgroundColor: '#0B0D11',
  },
});
