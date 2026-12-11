import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Dimensions, StatusBar, Easing } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const VIDEO_SIZE = Math.min(width * 0.94, 420);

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
    // Video hazir oldugu anda (readyToPlay) Android'de kesin olarak oynatmayi baslat
    const statusSub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') {
        player.play();
      }
    });

    // Video bitince yumusakca kapat
    const endSub = player.addListener('playToEnd', () => {
      finishSafely();
    });

    // Ilk render sonrasi garanti baslatma ve guvenlik zamanlayicisi
    const kickTimer = setTimeout(() => {
      try {
        player.play();
      } catch (e) {}
    }, 120);

    const safetyTimer = setTimeout(finishSafely, 3800);

    const hapticTimer = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }, 2100);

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
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      <View style={styles.videoFrame}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="contain"
          nativeControls={false}
        />

        {/* Saf siyah (#000000) filigran maskeleri - video zeminiyle sifir renk farki */}
        <View pointerEvents="none" style={styles.topLeftMask} />
        <View pointerEvents="none" style={styles.bottomRightMask} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  videoFrame: {
    width: VIDEO_SIZE,
    height: VIDEO_SIZE,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  video: {
    width: VIDEO_SIZE,
    height: VIDEO_SIZE,
    backgroundColor: '#000000',
  },
  topLeftMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 68,
    height: 54,
    backgroundColor: '#000000',
  },
  bottomRightMask: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 150,
    height: 48,
    backgroundColor: '#000000',
  },
});
