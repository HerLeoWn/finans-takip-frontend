import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Dimensions, StatusBar, Easing } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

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
    }, 100);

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
    <Animated.View pointerEvents="auto" style={[styles.container, { opacity: fadeOut }]}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0D10" />

      <View style={styles.videoWrapper}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          nativeControls={false}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0A0D10',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  videoWrapper: {
    width: width,
    height: width,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0A0D10',
  },
  video: {
    width: width * 1.14,
    height: width * 1.14,
    backgroundColor: '#0A0D10',
  },
});
