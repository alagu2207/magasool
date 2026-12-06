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
import { colors, radius, shadow } from '../theme';
import { useResponsive } from '../hooks/useResponsive';

/**
 * Intro media shown inside the startup dialog.
 * Replace with `require('../../assets/intro.gif')` once your animated .gif file is placed in assets/.
 */
const INTRO_MEDIA = require('../../assets/intro-box.jpg');

/** How long (ms) to keep the dialog visible once the GIF/image finishes loading before auto-closing. */
const AUTO_CLOSE_AFTER_LOAD_MS = 3200;

/** Safety fallback (ms) so the dialog never stays stuck if onLoad fails to fire. */
const FALLBACK_CLOSE_MS = 6500;

export function IntroDialog() {
  const { isMobile } = useResponsive();
  const [visible, setVisible] = useState(true);
  const [loaded, setLoaded] = useState(false);

  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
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
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(scale, {
        toValue: 0.96,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start(() => {
      setVisible(false);
    });
  };

  // Animate dialog entrance and arm a safety fallback timer on mount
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

  // Once the GIF / image finishes loading, auto-close after it plays
  const handleMediaLoad = () => {
    setLoaded(true);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(closeDialog, AUTO_CLOSE_AFTER_LOAD_MS);
  };

  if (!visible) return null;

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
            isMobile ? styles.cardMobile : styles.cardDesktop,
            { transform: [{ scale }] },
          ]}
        >
          {!loaded && (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color={colors.greenDeep} />
            </View>
          )}

          <Image
            source={INTRO_MEDIA}
            style={styles.media}
            resizeMode="cover"
            onLoad={handleMediaLoad}
            onError={closeDialog}
            accessibilityLabel="Magasool welcome animation"
          />

          <Pressable
            onPress={closeDialog}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close welcome dialog"
          >
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </Pressable>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 20, 11, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        } as any)
      : null),
  },
  card: {
    aspectRatio: 9 / 16,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: '#162819',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    position: 'relative',
    ...shadow.card,
  },
  cardDesktop: {
    width: 360,
    maxHeight: Platform.OS === 'web' ? ('84vh' as any) : 640,
  },
  cardMobile: {
    width: '84%',
    maxWidth: 340,
    maxHeight: Platform.OS === 'web' ? ('78vh' as any) : 560,
  },
  loaderWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
    backgroundColor: '#162819',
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
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});
