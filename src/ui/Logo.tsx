import React from 'react';
import { Image, StyleSheet } from 'react-native';

const LOGO_ASPECT = 1217 / 1103;

type Props = {
  /** 'light' = over light surfaces, 'dark' = over dark/hero surfaces */
  tone?: 'light' | 'dark';
  /** Rendered height of the logo in px. */
  height?: number;
  showTagline?: boolean;
};

export function Logo({ tone = 'light', height = 64 }: Props) {
  const isDark = tone === 'dark';
  const width = Math.round(height * LOGO_ASPECT);

  return (
    <Image
      source={isDark ? require('../../assets/logo-dark.png') : require('../../assets/logo.png')}
      style={[styles.img, { width, height }]}
      resizeMode="contain"
      accessibilityLabel="Magasool — Green. Fresh. Candor."
    />
  );
}

const styles = StyleSheet.create({
  img: {
    backgroundColor: 'transparent',
  },
});
