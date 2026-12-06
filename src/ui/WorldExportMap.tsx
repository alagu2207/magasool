import React, { useMemo, useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import worldAtlas from 'world-atlas/countries-110m.json';
import { colors, radius, shadow } from '../theme';

export type MarketKey = 'UAE' | 'Singapore' | 'Malaysia' | 'Australia';

type MarketPoint = {
  key: MarketKey;
  countryId: string;
  label: string;
  hub: string;
  mode: string;
  coords: [number, number];
  color: string;
  labelDx: number;
  labelDy: number;
  curveLift: number;
};

const MAP_W = 1000;
const MAP_H = 480;

const INDIA_COORDS: [number, number] = [78.9629, 20.5937];

const MARKET_POINTS: MarketPoint[] = [
  {
    key: 'UAE',
    countryId: '784',
    label: 'UAE',
    hub: 'Dubai / Jebel Ali Port',
    mode: 'Air & Sea Cold-Chain',
    coords: [55.2708, 25.2048],
    color: '#E65100',
    labelDx: -14,
    labelDy: -14,
    curveLift: -28,
  },
  {
    key: 'Malaysia',
    countryId: '458',
    label: 'Malaysia',
    hub: 'Port Klang / Kuala Lumpur',
    mode: 'Air & Reefer Sea Freight',
    coords: [101.6869, 3.139],
    color: '#15803D',
    labelDx: 10,
    labelDy: -14,
    curveLift: -24,
  },
  {
    key: 'Singapore',
    countryId: '702',
    label: 'Singapore',
    hub: 'Singapore Hub',
    mode: 'Air Cargo & Reefer Sea',
    coords: [103.8198, 1.3521],
    color: '#0D9488',
    labelDx: 24,
    labelDy: 18,
    curveLift: 24,
  },
  {
    key: 'Australia',
    countryId: '036',
    label: 'Australia',
    hub: 'Sydney / Melbourne',
    mode: 'Air Cargo & Reefer Container',
    coords: [133.7751, -25.2744],
    color: '#15803D',
    labelDx: 0,
    labelDy: 22,
    curveLift: -38,
  },
];

const MARKET_BY_COUNTRY_ID: Record<string, MarketPoint> = {
  '784': MARKET_POINTS[0],
  '458': MARKET_POINTS[1],
  '702': MARKET_POINTS[2],
  '036': MARKET_POINTS[3],
};

type Props = {
  selectedMarket: MarketKey | null;
  onSelectMarket: (market: MarketKey | null) => void;
  compact?: boolean;
};

export function WorldExportMap({ selectedMarket, onSelectMarket, compact }: Props) {
  const [hoveredCountry, setHoveredCountry] = useState<{ id: string; name: string } | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Precompute accurate Natural Earth geography once
  const geo = useMemo(() => {
    const topo = worldAtlas as any;
    const fc = feature(topo, topo.objects.countries) as any;
    const features = (fc.features as any[]).filter((f) => String(f.id) !== '010'); // omit Antarctica

    const projection = geoNaturalEarth1().fitExtent(
      [
        [18, 18],
        [MAP_W - 18, MAP_H - 18],
      ],
      { type: 'FeatureCollection', features } as any,
    );

    const pathGen = geoPath(projection);
    const graticuleD = pathGen(geoGraticule10()) || '';
    const sphereD = pathGen({ type: 'Sphere' } as any) || '';

    const countries = features.map((f, idx) => ({
      id: String(f.id ?? idx),
      name: String(f.properties?.name ?? 'Country'),
      d: pathGen(f) || '',
    }));

    const indiaPt = projection(INDIA_COORDS) || [710, 211];
    const routes = MARKET_POINTS.map((m) => {
      const pt = projection(m.coords) || [700, 200];
      const mx = (indiaPt[0] + pt[0]) / 2;
      const my = (indiaPt[1] + pt[1]) / 2 + m.curveLift;
      const arcD = `M ${indiaPt[0].toFixed(1)},${indiaPt[1].toFixed(1)} Q ${mx.toFixed(1)},${my.toFixed(1)} ${pt[0].toFixed(1)},${pt[1].toFixed(1)}`;
      return { ...m, pt, arcD };
    });

    return { countries, graticuleD, sphereD, indiaPt, routes };
  }, []);

  const activeInfo = useMemo(
    () => (selectedMarket ? geo.routes.find((r) => r.key === selectedMarket) ?? null : null),
    [selectedMarket, geo.routes],
  );

  // Compute SVG viewBox from zoom + pan centered around Indo-Pacific corridor when zoomed
  const viewBox = useMemo(() => {
    const vw = MAP_W / zoom;
    const vh = MAP_H / zoom;
    // Focus center shifts toward India/Asia-Pacific as zoom increases
    const focusX = zoom === 1 ? MAP_W / 2 : 735;
    const focusY = zoom === 1 ? MAP_H / 2 : 255;
    const x = Math.max(0, Math.min(MAP_W - vw, focusX - vw / 2 - pan.x));
    const y = Math.max(0, Math.min(MAP_H - vh, focusY - vh / 2 - pan.y));
    return `${x.toFixed(1)} ${y.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
  }, [zoom, pan]);

  const setCorridorView = () => {
    setZoom(2.0);
    setPan({ x: 0, y: 0 });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    onSelectMarket(null);
  };

  const zoomIn = () => setZoom((z) => Math.min(3.2, Number((z + 0.5).toFixed(1))));
  const zoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.5).toFixed(1)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  if (Platform.OS !== 'web') {
    return (
      <View style={[styles.nativeFallback, compact && { minHeight: 260 }]}>
        <Ionicons name="earth-outline" size={44} color={colors.greenDeep} />
        <Text style={styles.nativeTitle}>India → Global Export Network</Text>
        <Text style={styles.nativeSub}>UAE • Singapore • Malaysia • Australia</Text>
      </View>
    );
  }

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      {/* Top Floating Toolbar */}
      <View style={styles.topBar}>
        {/* Left: Hover / Active Status Pill */}
        <View style={styles.statusPill}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText} numberOfLines={1}>
            {hoveredCountry
              ? hoveredCountry.id === '356'
                ? 'India — Magasool Origin Hub'
                : MARKET_BY_COUNTRY_ID[hoveredCountry.id]
                ? `${hoveredCountry.name} — Active Export Market`
                : hoveredCountry.name
              : activeInfo
              ? `India → ${activeInfo.label} (${activeInfo.hub})`
              : 'Interactive Global Export Map • Hover or select a route'}
          </Text>
        </View>

        {/* Right: Integrated Map Controls */}
        <View style={styles.controls}>
          <Pressable
            onPress={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            style={[styles.ctrlBtn, zoom === 1 && styles.ctrlBtnActive]}
          >
            <Text style={[styles.ctrlText, zoom === 1 && styles.ctrlTextActive]}>World</Text>
          </Pressable>
          <Pressable
            onPress={setCorridorView}
            style={[styles.ctrlBtn, zoom > 1 && styles.ctrlBtnActive]}
          >
            <Text style={[styles.ctrlText, zoom > 1 && styles.ctrlTextActive]}>Corridor</Text>
          </Pressable>
          <Pressable onPress={zoomIn} style={styles.iconBtn} accessibilityLabel="Zoom in">
            <Ionicons name="add" size={16} color={colors.ink} />
          </Pressable>
          <Pressable onPress={zoomOut} style={styles.iconBtn} accessibilityLabel="Zoom out">
            <Ionicons name="remove" size={16} color={colors.ink} />
          </Pressable>
          <Pressable onPress={resetView} style={styles.iconBtn} accessibilityLabel="Reset map">
            <Ionicons name="refresh" size={14} color={colors.ink} />
          </Pressable>
        </View>
      </View>

      {/* Interactive SVG World Map (Natural Earth Projection) */}
      <div
        style={{
          width: '100%',
          height: '100%',
          flex: 1,
          cursor: zoom > 1 ? 'grab' : 'default',
          userSelect: 'none',
        }}
        onMouseDown={(e) => {
          if (zoom <= 1) return;
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            origX: pan.x,
            origY: pan.y,
          };
        }}
        onMouseMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = (e.clientX - dragRef.current.startX) / zoom;
          const dy = (e.clientY - dragRef.current.startY) / zoom;
          setPan({
            x: Math.max(-220, Math.min(220, dragRef.current.origX + dx)),
            y: Math.max(-140, Math.min(140, dragRef.current.origY + dy)),
          });
        }}
        onMouseUp={() => {
          dragRef.current.active = false;
        }}
        onMouseLeave={() => {
          dragRef.current.active = false;
          setHoveredCountry(null);
        }}
      >
        <svg
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid meet"
          style={{ width: '100%', height: '100%', display: 'block', minHeight: compact ? 270 : 390 }}
          role="img"
          aria-label="Interactive Natural Earth world map showing Magasool export routes from India to UAE, Singapore, Malaysia, and Australia"
        >
          <defs>
            <linearGradient id="oceanGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F2F8F4" />
              <stop offset="100%" stopColor="#E4F1E9" />
            </linearGradient>
            <filter id="hubGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#15803D" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* Globe Ocean Sphere */}
          <path d={geo.sphereD} fill="url(#oceanGrad)" stroke="#CCE0D2" strokeWidth={1.2} />

          {/* Latitude / Longitude Graticule */}
          <path d={geo.graticuleD} fill="none" stroke="#CFE3D5" strokeWidth={0.45} strokeDasharray="2 2" opacity={0.75} />

          {/* All 176 Natural Earth Countries */}
          <g>
            {geo.countries.map((c) => {
              const isIndia = c.id === '356';
              const market = MARKET_BY_COUNTRY_ID[c.id];
              const isHovered = hoveredCountry?.id === c.id;
              const isSelected = market && selectedMarket === market.key;

              let fill = '#D1E5D7';
              let stroke = '#FFFFFF';
              let strokeWidth = 0.6;

              if (isIndia) {
                fill = '#15803D';
                stroke = '#0B4D23';
                strokeWidth = 0.9;
              } else if (market) {
                fill = market.key === 'UAE' ? '#EA580C' : '#16A34A';
                stroke = '#FFFFFF';
                strokeWidth = isSelected ? 1.2 : 0.7;
              } else if (isHovered) {
                fill = '#9FCAA9';
              }

              if (isHovered && !isIndia && !market) {
                fill = '#A9D3B4';
              } else if (isHovered && market) {
                fill = market.key === 'UAE' ? '#C2410C' : '#15803D';
              }

              return (
                <path
                  key={c.id}
                  d={c.d}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  style={{ cursor: 'pointer', transition: 'fill 0.18s ease' }}
                  onMouseEnter={() => setHoveredCountry({ id: c.id, name: c.name })}
                  onClick={() => {
                    if (market) {
                      onSelectMarket(selectedMarket === market.key ? null : market.key);
                    }
                  }}
                />
              );
            })}
          </g>

          {/* Trade Route Arcs from India */}
          <g>
            {geo.routes.map((r) => {
              const isHighlighted = !selectedMarket || selectedMarket === r.key;
              return (
                <g key={r.key} style={{ cursor: 'pointer' }} onClick={() => onSelectMarket(selectedMarket === r.key ? null : r.key)}>
                  {/* Subtle glow backdrop under active arc */}
                  <path
                    d={r.arcD}
                    fill="none"
                    stroke={r.color}
                    strokeWidth={isHighlighted ? 5 / Math.sqrt(zoom) : 0}
                    strokeLinecap="round"
                    opacity={0.14}
                  />
                  {/* Dashed export path */}
                  <path
                    d={r.arcD}
                    fill="none"
                    stroke={r.color}
                    strokeWidth={(selectedMarket === r.key ? 3 : 2.1) / Math.sqrt(zoom)}
                    strokeDasharray={`${5 / Math.sqrt(zoom)} ${4 / Math.sqrt(zoom)}`}
                    strokeLinecap="round"
                    opacity={isHighlighted ? 0.95 : 0.25}
                  />
                </g>
              );
            })}
          </g>

          {/* Destination Pins & Labels */}
          {geo.routes.map((r) => {
            const isHighlighted = !selectedMarket || selectedMarket === r.key;
            const scale = 1 / Math.sqrt(zoom);
            return (
              <g
                key={`pin-${r.key}`}
                style={{ cursor: 'pointer' }}
                opacity={isHighlighted ? 1 : 0.45}
                onMouseEnter={() => setHoveredCountry({ id: r.countryId, name: r.label })}
                onClick={() => onSelectMarket(selectedMarket === r.key ? null : r.key)}
              >
                <circle cx={r.pt[0]} cy={r.pt[1]} r={9 * scale} fill={r.color} opacity={0.22} />
                <circle cx={r.pt[0]} cy={r.pt[1]} r={4.8 * scale} fill={r.color} stroke="#FFFFFF" strokeWidth={1.3 * scale} />
                <text
                  x={r.pt[0] + r.labelDx * scale}
                  y={r.pt[1] + r.labelDy * scale}
                  fontSize={11 * scale}
                  fontWeight="800"
                  fill="#0F172A"
                  textAnchor="middle"
                  stroke="#FFFFFF"
                  strokeWidth={2.6 * scale}
                  paintOrder="stroke"
                >
                  {r.label}
                </text>
              </g>
            );
          })}

          {/* India Origin Hub Pin */}
          <g>
            <circle cx={geo.indiaPt[0]} cy={geo.indiaPt[1]} r={12 / Math.sqrt(zoom)} fill="#15803D" opacity={0.24} />
            <circle
              cx={geo.indiaPt[0]}
              cy={geo.indiaPt[1]}
              r={6 / Math.sqrt(zoom)}
              fill="#15803D"
              stroke="#FFFFFF"
              strokeWidth={1.8 / Math.sqrt(zoom)}
              filter="url(#hubGlow)"
            />
            <text
              x={geo.indiaPt[0]}
              y={geo.indiaPt[1] - 16 / Math.sqrt(zoom)}
              fontSize={11.5 / Math.sqrt(zoom)}
              fontWeight="900"
              fill="#0E5A2A"
              textAnchor="middle"
              stroke="#FFFFFF"
              strokeWidth={3 / Math.sqrt(zoom)}
              paintOrder="stroke"
            >
              India (Hub)
            </text>
          </g>
        </svg>
      </div>

      {/* Bottom Legend & Active Route Details */}
      <View style={styles.legendBar}>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#15803D' }]} />
            <Text style={styles.legendText}>Origin: India</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#EA580C' }]} />
            <Text style={styles.legendText}>UAE Hub</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#16A34A' }]} />
            <Text style={styles.legendText}>APAC Markets</Text>
          </View>
        </View>
        {activeInfo ? (
          <Text style={styles.routeBadge}>
            {activeInfo.hub} • {activeInfo.mode}
          </Text>
        ) : (
          <Text style={styles.hintText}>Click a country or card to highlight route</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#EDF6F0',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#D2E5D7',
    overflow: 'hidden',
    position: 'relative',
    minHeight: 400,
    ...shadow.soft,
  },
  wrapCompact: {
    minHeight: 300,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8 as unknown as number,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderBottomWidth: 1,
    borderBottomColor: '#DCEADF',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.greenDeep,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.ink,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6 as unknown as number,
  },
  ctrlBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: '#F3F7F4',
    borderWidth: 1,
    borderColor: '#D4E4D8',
  },
  ctrlBtnActive: {
    backgroundColor: colors.greenDeep,
    borderColor: colors.greenDeep,
  },
  ctrlText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.ink,
  },
  ctrlTextActive: {
    color: colors.white,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D4E4D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8 as unknown as number,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderTopWidth: 1,
    borderTopColor: '#DCEADF',
  },
  legendItems: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14 as unknown as number,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.ink,
  },
  routeBadge: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.greenDeep,
  },
  hintText: {
    fontSize: 11.5,
    color: colors.muted,
    fontWeight: '500',
  },
  nativeFallback: {
    flex: 1,
    minHeight: 320,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EDF6F0',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#D2E5D7',
    padding: 24,
  },
  nativeTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 10,
  },
  nativeSub: {
    fontSize: 13,
    color: colors.body,
    marginTop: 4,
  },
});
