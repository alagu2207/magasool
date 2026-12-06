import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '../theme';
import { Container } from '../ui/Container';
import { Button } from '../ui/Button';
import { useResponsive } from '../hooks/useResponsive';
import { useFormModal } from '../forms/FormModalProvider';
import { trackEvent } from '../analytics/analytics';
import { CTA_BANNER } from '../data';

export function CTABanner() {
  const { isMobile, isTablet } = useResponsive();
  const { openForm } = useFormModal();
  const stack = isMobile || isTablet;

  const scrollToSection = (id: string) => {
    trackEvent('cta_banner_click', { target: id });
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
  };

  const handleRequestQuote = () => {
    trackEvent('cta_banner_click', { target: 'rfq-form' });
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const el = document.getElementById('rfq-form');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }
    openForm('buyer');
  };

  return (
    <View style={styles.section}>
      <Container>
        <LinearGradient
          colors={['#145A2B', '#0E3B1C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.banner, stack && styles.bannerStack]}
        >
          <View style={[styles.copyWrap, stack && styles.copyWrapStack]}>
            <Text style={styles.title}>{CTA_BANNER.title}</Text>
            <Text style={styles.subtitle}>{CTA_BANNER.subtitle}</Text>
          </View>

          <View style={[styles.actionWrap, stack && styles.actionWrapStack]}>
            <Button
              label={CTA_BANNER.ctaPrimary}
              variant="orange"
              size="md"
              icon="arrow-forward"
              iconPosition="right"
              onPress={handleRequestQuote}
            />
            <Button
              label={CTA_BANNER.ctaSecondary}
              variant="white-outline"
              size="md"
              onPress={() => scrollToSection('products')}
            />
          </View>
        </LinearGradient>
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 32,
  },
  banner: {
    borderRadius: radius.md,
    paddingVertical: 32,
    paddingHorizontal: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },
  bannerStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingVertical: 28,
    paddingHorizontal: 22,
  },
  copyWrap: {
    flex: 1.5,
    paddingRight: 24,
  },
  copyWrapStack: {
    paddingRight: 0,
    marginBottom: 18,
  },
  title: {
    color: colors.white,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14.5,
    lineHeight: 21,
    maxWidth: 580,
  },
  actionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12 as unknown as number,
  },
  actionWrapStack: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
