import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, Pressable } from 'react-native';
import { colors, radius, shadow } from '../theme';
import { Container } from '../ui/Container';
import { WorldExportMap, MarketKey } from '../ui/WorldExportMap';
import { useResponsive } from '../hooks/useResponsive';
import { GLOBAL_MARKETS } from '../data';

export function GlobalMarkets() {
  const { isMobile, isTablet } = useResponsive();
  const stack = isMobile || isTablet;
  const [selectedMarket, setSelectedMarket] = useState<MarketKey | null>(null);

  return (
    <View style={styles.section} nativeID="global-markets">
      <Container>
        <View style={styles.header}>
          <Text style={styles.title}>
            Connecting Indian Produce with <Text style={styles.titleGreen}>{GLOBAL_MARKETS.highlight}</Text>
          </Text>
          <Text style={styles.subtitle}>{GLOBAL_MARKETS.subtitle}</Text>
        </View>

        {/* 4 Interactive Country Cards */}
        <View style={[styles.destinationsRow, stack && styles.destinationsRowStack]}>
          {GLOBAL_MARKETS.destinations.map((dest) => {
            const key = dest.country as MarketKey;
            const isSelected = selectedMarket === key;
            return (
              <Pressable
                key={dest.country}
                onPress={() => setSelectedMarket(isSelected ? null : key)}
                style={({ pressed }) => [
                  styles.destCard,
                  stack && styles.destCardStack,
                  isSelected && styles.destCardSelected,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <View style={[styles.flagCircle, isSelected && styles.flagCircleSelected]}>
                  <Text style={styles.flagEmoji}>{dest.flag}</Text>
                </View>
                <View style={styles.destInfo}>
                  <Text style={[styles.countryName, isSelected && styles.countryNameSelected]}>{dest.country}</Text>
                  <Text style={styles.countryNote}>{dest.note}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Integrated World Map & Port Logistics Composite */}
        <View style={[styles.visualRow, stack && styles.visualRowStack]}>
          <View style={styles.mapContainer}>
            <WorldExportMap
              selectedMarket={selectedMarket}
              onSelectMarket={setSelectedMarket}
              compact={isMobile}
            />
          </View>

          {/* Port / Terminal Image on Right */}
          <View style={[styles.portImageWrap, stack && styles.portImageWrapStack]}>
            <Image
              source={require('../../assets/mockup/global-port.jpg')}
              style={styles.portImage}
              resizeMode="cover"
              accessibilityLabel="International shipping port and air cargo export terminal"
            />
          </View>
        </View>
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 64,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.ink,
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 10,
  },
  titleGreen: {
    color: colors.greenDeep,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.body,
    textAlign: 'center',
    maxWidth: 700,
  },
  destinationsRow: {
    flexDirection: 'row',
    gap: 14 as unknown as number,
    marginBottom: 24,
  },
  destinationsRowStack: {
    flexWrap: 'wrap',
  },
  destCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#DFECE2',
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: 16,
    ...shadow.soft,
  },
  destCardSelected: {
    borderColor: colors.greenDeep,
    backgroundColor: '#F3FAF5',
  },
  destCardStack: {
    flexBasis: '48%',
    flex: 0,
    marginBottom: 10,
  },
  flagCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F6F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  flagCircleSelected: {
    backgroundColor: '#DCFCE7',
  },
  flagEmoji: {
    fontSize: 22,
  },
  destInfo: {
    flex: 1,
  },
  countryName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 2,
  },
  countryNameSelected: {
    color: colors.greenDeep,
  },
  countryNote: {
    fontSize: 12,
    color: colors.muted,
  },
  visualRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 20 as unknown as number,
  },
  visualRowStack: {
    flexDirection: 'column',
  },
  mapContainer: {
    flex: 2.3,
  },
  portImageWrap: {
    flex: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: '#E8F2EA',
    minHeight: 400,
    ...shadow.soft,
  },
  portImageWrapStack: {
    minHeight: 240,
  },
  portImage: {
    width: '100%',
    height: '100%',
  },
});
