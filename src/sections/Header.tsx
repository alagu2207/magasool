import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow } from '../theme';
import { Logo } from '../ui/Logo';
import { Button } from '../ui/Button';
import { useResponsive } from '../hooks/useResponsive';
import { useNav, Route } from '../nav/NavProvider';
import { useFormModal } from '../forms/FormModalProvider';
import { trackEvent } from '../analytics/analytics';
import { NAV } from '../data';

const SECTION_IDS: Record<string, string> = {
  Home: 'top',
  'About Us': 'why-choose',
  'Our Products': 'products',
  'Export Process': 'export-process',
  'Mission & Vision': 'mission-vision',
  'Contact Us': 'rfq-form',
};

const ROUTE_FOR: Record<string, Route> = {
  Home: 'home',
  'About Us': 'home',
  'Our Products': 'home',
  'Export Process': 'home',
  'Mission & Vision': 'home',
  'Contact Us': 'home',
};

type HeaderProps = {
  onScrollTop?: () => void;
  scrolled?: boolean;
};

export function Header({ onScrollTop, scrolled = false }: HeaderProps) {
  const { isMobile, isTablet } = useResponsive();
  const { route, navigate } = useNav();
  const { openForm } = useFormModal();
  const [active, setActive] = useState('Home');
  const [open, setOpen] = useState(false);

  // Over the dark full-screen hero at the top, render ultra-sheer dark crystal glass.
  // Once scrolled (or on inner pages), shift to bright frosted glass for high legibility.
  const overHero = route === 'home' && !scrolled;

  const scrollToSection = (id: string) => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      if (id === 'top') {
        onScrollTop?.();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (id === 'top') {
      onScrollTop?.();
    }
  };

  const go = (item: string) => {
    setActive(item);
    trackEvent('nav_click', { item, location: 'header' });
    const targetRoute = ROUTE_FOR[item] ?? 'home';
    if (route !== targetRoute) {
      navigate(targetRoute);
      setTimeout(() => {
        scrollToSection(SECTION_IDS[item] ?? 'top');
      }, 150);
    } else {
      scrollToSection(SECTION_IDS[item] ?? 'top');
    }
  };

  const handleRequestQuote = () => {
    trackEvent('cta_click', { label: 'Request a Quote', location: 'header' });
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const el = document.getElementById('rfq-form');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }
    openForm('buyer');
  };

  const compactNav = isMobile || isTablet;

  return (
    <View
      style={[
        styles.bar,
        isMobile && styles.barMobile,
        overHero ? styles.barHeroGlass : styles.barScrolledGlass,
      ]}
    >
      <View style={[styles.inner, isMobile && styles.innerMobile]}>
        <View style={styles.row}>
          <Pressable
            onPress={() => go('Home')}
            style={styles.brand}
            accessibilityRole="link"
            accessibilityLabel="Magasool — Home"
          >
            <Logo
              tone={overHero ? 'dark' : 'light'}
              height={isMobile ? 92 : 172}
              showTagline={!isMobile}
            />
          </Pressable>

          {!compactNav && (
            <View style={styles.nav}>
              {NAV.map((item) => {
                const isActive = item === active;
                return (
                  <Pressable
                    key={item}
                    onPress={() => go(item)}
                    style={({ pressed }) => [
                      styles.navItem,
                      isActive && (overHero ? styles.navItemActiveHero : styles.navItemActiveScrolled),
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.navText,
                        overHero ? styles.navTextHero : styles.navTextScrolled,
                        isActive && (overHero ? styles.navTextActiveHero : styles.navTextActiveScrolled),
                      ]}
                    >
                      {item}
                    </Text>
                    {isActive && (
                      <View
                        style={[
                          styles.navUnderline,
                          overHero && styles.navUnderlineHero,
                        ]}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          {!compactNav ? (
            <View style={styles.actions}>
              <Button
                label="Request a Quote"
                variant="orange"
                size="lg"
                icon="paper-plane-outline"
                iconPosition="left"
                onPress={handleRequestQuote}
                style={styles.quoteBtn}
              />
            </View>
          ) : (
            <Pressable
              onPress={() => setOpen((o) => !o)}
              style={[styles.burger, overHero && styles.burgerHero]}
              accessibilityLabel={open ? 'Close navigation menu' : 'Open navigation menu'}
            >
              <Ionicons
                name={open ? 'close' : 'menu'}
                size={28}
                color={overHero ? '#FFFFFF' : colors.ink}
              />
            </Pressable>
          )}
        </View>

        {compactNav && open && (
          <View style={[styles.mobileMenu, overHero && styles.mobileMenuHero]}>
            {NAV.map((item) => {
              const isActive = item === active;
              return (
                <Pressable
                  key={item}
                  onPress={() => {
                    go(item);
                    setOpen(false);
                  }}
                  style={styles.mobileItem}
                >
                  <Text
                    style={[
                      styles.mobileNavText,
                      overHero ? styles.navTextHero : styles.navTextScrolled,
                      isActive && (overHero ? styles.navTextActiveHero : styles.navTextActiveScrolled),
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
            <View style={styles.mobileActions}>
              <Button
                label="Request a Quote"
                variant="orange"
                size="md"
                icon="paper-plane-outline"
                iconPosition="left"
                full
                onPress={() => {
                  handleRequestQuote();
                  setOpen(false);
                }}
              />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 224,
    paddingVertical: 32,
    justifyContent: 'center',
    borderBottomWidth: 1,
    // Pin over the top of the page so the transparent glass blurs the hero & scrolled content
    position: Platform.OS === 'web' ? ('fixed' as any) : 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(18px) saturate(160%)',
          WebkitBackdropFilter: 'blur(18px) saturate(160%)',
          transition: 'background-color 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease',
        } as any)
      : null),
  },
  barMobile: {
    minHeight: 164,
    paddingVertical: 24,
  },
  barHeroGlass: {
    backgroundColor: 'rgba(6, 20, 11, 0.28)',
    borderBottomColor: 'rgba(255, 255, 255, 0.16)',
  },
  barScrolledGlass: {
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderBottomColor: 'rgba(21, 128, 61, 0.12)',
    ...shadow.soft,
  },
  inner: {
    width: '100%',
    maxWidth: 1600,
    alignSelf: 'center',
    paddingHorizontal: 44,
  },
  innerMobile: {
    paddingHorizontal: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20 as unknown as number,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10 as unknown as number,
  },
  navItem: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
  },
  navItemActiveHero: {
    backgroundColor: 'rgba(74, 222, 128, 0.14)',
  },
  navItemActiveScrolled: {
    backgroundColor: 'rgba(21, 128, 61, 0.08)',
  },
  navText: {
    fontSize: 17.5,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  navTextHero: {
    color: 'rgba(255, 255, 255, 0.88)',
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  navTextScrolled: {
    color: colors.ink,
  },
  navTextActiveHero: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  navTextActiveScrolled: {
    color: colors.greenDeep,
    fontWeight: '700',
  },
  navUnderline: {
    marginTop: 4,
    height: 2.5,
    width: 24,
    borderRadius: 2,
    backgroundColor: colors.greenDeep,
  },
  navUnderlineHero: {
    backgroundColor: '#4ADE80',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quoteBtn: {
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  burger: {
    padding: 8,
    borderRadius: radius.sm,
  },
  burgerHero: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  mobileMenu: {
    marginTop: 14,
    paddingTop: 12,
    paddingHorizontal: 12,
    paddingBottom: 14,
    borderRadius: radius.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 4 as unknown as number,
  },
  mobileMenuHero: {
    backgroundColor: 'rgba(8, 24, 14, 0.90)',
    borderTopColor: 'rgba(255, 255, 255, 0.16)',
  },
  mobileItem: {
    paddingVertical: 11,
  },
  mobileNavText: {
    fontSize: 16,
    fontWeight: '600',
  },
  mobileActions: {
    marginTop: 12,
  },
});
