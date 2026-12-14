import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../hooks/useResponsive';

const INTRO_MOBILE_GIF = require('../../assets/intro.gif');
const INTRO_WEB_GIF = require('../../assets/intro-web.gif');

/** Exact playback duration (ms) of both intro GIFs (10.00s) before auto-closing. */
const AUTO_CLOSE_AFTER_LOAD_MS = 10000;

/** Safety fallback (ms) if onLoad fails or network is slow. */
const FALLBACK_CLOSE_MS = 18000;

export function IntroDialog() {
  const { isMobile } = useResponsive();
  const gifSource = isMobile ? INTRO_MOBILE_GIF : INTRO_WEB_GIF;

  const [visible, setVisible] = useState(true);
  const [loaded, setLoaded] = useState(false);

  const opacity = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closingRef = useRef(false);

  const closeDialog = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    Animated.timing(opacity, {
      toValue: 0,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setVisible(false);
    });
  };

  // Entrance fade + safety fallback timer
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    const fallback = setTimeout(closeDialog, FALLBACK_CLOSE_MS);
    return () => {
      clearTimeout(fallback);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Once the GIF finishes loading, run progress bar and auto-close after playback finishes
  const handleMediaLoad = () => {
    if (loaded) return;
    setLoaded(true);
    Animated.timing(progress, {
      toValue: 1,
      duration: AUTO_CLOSE_AFTER_LOAD_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();

    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(closeDialog, AUTO_CLOSE_AFTER_LOAD_MS);
  };

  if (!visible) return null;

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeDialog}
    >
      <Animated.View style={[styles.fullScreen, { opacity }]}>
        {/* Full-screen ambient blurred fill matching the live GIF */}
        <View style={styles.ambientWrap} pointerEvents="none">
          <Image
            source={gifSource}
            style={[
              styles.ambientImg,
              Platform.OS === 'web'
                ? ({ filter: 'blur(30px) brightness(0.55) saturate(1.15)', transform: [{ scale: 1.12 }] } as any)
                : { opacity: 0.45 },
            ]}
            resizeMode="cover"
          />
        </View>

        {!loaded && (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color="#4ADE80" />
          </View>
        )}

        {/* Full-screen uncropped GIF (16:9 website GIF on desktop, 9:16 mobile GIF on phone) */}
        <Image
          source={gifSource}
          style={styles.media}
          resizeMode="contain"
          onLoad={handleMediaLoad}
          onError={closeDialog}
          accessibilityLabel="Magasool packing animation"
        />

        <Pressable
          onPress={closeDialog}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Close welcome dialog"
        >
          <Ionicons name="close" size={22} color="#FFFFFF" />
        </Pressable>

        {/* Bottom progress bar */}
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#0A190E',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  ambientWrap: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  ambientImg: {
    width: '100%',
    height: '100%',
  },
  loaderWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
    backgroundColor: '#0A190E',
  },
  media: {
    width: '100%',
    height: '100%',
    zIndex: 2,
  },
  closeBtn: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    zIndex: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4ADE80',
  },
});
