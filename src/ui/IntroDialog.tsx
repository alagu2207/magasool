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
import { radius, shadow } from '../theme';
import { useResponsive } from '../hooks/useResponsive';

const INTRO_GIF = require('../../assets/intro.gif');

/** Exact playback duration (ms) of assets/intro.gif (10.00s) before auto-closing. */
const AUTO_CLOSE_AFTER_LOAD_MS = 10000;

/** Safety fallback (ms) if onLoad fails or network is slow. */
const FALLBACK_CLOSE_MS = 18000;

export function IntroDialog() {
  const { isMobile } = useResponsive();
  const [visible, setVisible] = useState(true);
  const [loaded, setLoaded] = useState(false);

  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.95)).current;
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
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(scale, {
        toValue: 0.96,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start(() => {
      setVisible(false);
    });
  };

  // Entrance fade + safety fallback timer
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();

    const fallback = setTimeout(closeDialog, FALLBACK_CLOSE_MS);
    return () => {
      clearTimeout(fallback);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Once the GIF finishes loading, run progress bar and auto-close after it completes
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
      <Animated.View style={[styles.backdrop, { opacity }]}>
        <Animated.View
          style={[
            styles.card,
            isMobile ? styles.cardMobile : styles.cardLaptop,
            { transform: [{ scale }] },
          ]}
        >
          {!loaded && (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color="#4ADE80" />
            </View>
          )}

          {/* Full-bleed landscape GIF filling 100% of the dialog box */}
          <Image
            source={INTRO_GIF}
            style={styles.media}
            resizeMode="cover"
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
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </Pressable>

          {/* Subtle progress bar showing auto-close timing */}
          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 20, 11, 0.76)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
        } as any)
      : null),
  },
  card: {
    aspectRatio: 5 / 4,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: '#132416',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    position: 'relative',
    ...shadow.card,
  },
  cardLaptop: {
    width: 740,
    maxWidth: '90%',
    maxHeight: Platform.OS === 'web' ? ('84vh' as any) : 580,
  },
  cardMobile: {
    width: '94%',
    maxWidth: 480,
    maxHeight: Platform.OS === 'web' ? ('76vh' as any) : 380,
  },
  loaderWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
    backgroundColor: 'rgba(19, 36, 22, 0.9)',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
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
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    zIndex: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4ADE80',
  },
});
