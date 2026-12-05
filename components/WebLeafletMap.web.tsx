// components/WebLeafletMap.web.tsx — Real interactive Leaflet map with Light/Dark theme & green route lines
import { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import 'leaflet/dist/leaflet.css';
import type * as LeafletNS from 'leaflet';
import type { WebLeafletMapProps } from './WebLeafletMap';
import { COLORS } from '@/lib/theme';

const OSM_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const DARK_TILE_FILTER = 'invert(95%) hue-rotate(180deg) brightness(92%) contrast(95%) saturate(85%)';

export default function WebLeafletMap({
  center,
  zoom = 14,
  userLocation,
  waypoints = [],
  startPoint,
  summitPoint,
  endPoint,
  isDark = false,
}: Readonly<WebLeafletMapProps>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const layersRef = useRef<LeafletNS.LayerGroup | null>(null);

  // Initialize Leaflet map once on client mount (SSR-safe)
  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current || mapRef.current) return;

    const L = require('leaflet') as typeof LeafletNS;

    const map = L.map(containerRef.current, {
      center: [center.latitude, center.longitude],
      zoom,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer(OSM_TILES, {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);

    const tilePane = map.getPane('tilePane');
    if (tilePane) {
      tilePane.style.filter = isDark ? DARK_TILE_FILTER : 'none';
    }

    const layers = L.layerGroup().addTo(map);
    mapRef.current = map;
    layersRef.current = layers;

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  // Apply dark forest filter only to the tile pane so green route lines/markers stay vibrant
  useEffect(() => {
    if (typeof window === 'undefined' || !mapRef.current) return;
    const tilePane = mapRef.current.getPane('tilePane');
    if (tilePane) {
      tilePane.style.filter = isDark ? DARK_TILE_FILTER : 'none';
    }
  }, [isDark]);

  // Re-center map when center prop changes
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setView([center.latitude, center.longitude], zoom, { animate: true });
  }, [center.latitude, center.longitude, zoom]);

  // Update markers, user dot, and green route polyline
  useEffect(() => {
    if (typeof window === 'undefined' || !layersRef.current || !mapRef.current) return;
    const L = require('leaflet') as typeof LeafletNS;
    const group = layersRef.current;
    group.clearLayers();

    if (waypoints.length > 1) {
      const latlngs = waypoints.map((p) => [p.latitude, p.longitude] as [number, number]);
      L.polyline(latlngs, { color: COLORS.forest, weight: 6, opacity: 0.9 }).addTo(group);
      L.polyline(latlngs, { color: COLORS.lime, weight: 3.5, opacity: 1 }).addTo(group);
    }

    if (startPoint) {
      L.circleMarker([startPoint.latitude, startPoint.longitude], {
        radius: 8,
        color: '#FFFFFF',
        weight: 3,
        fillColor: COLORS.forest,
        fillOpacity: 1,
      })
        .bindPopup('Start')
        .addTo(group);
    }

    if (summitPoint) {
      L.circleMarker([summitPoint.latitude, summitPoint.longitude], {
        radius: 9,
        color: COLORS.charcoal,
        weight: 3,
        fillColor: COLORS.lime,
        fillOpacity: 1,
      })
        .bindPopup('Summit')
        .addTo(group);
    }

    if (endPoint) {
      L.circleMarker([endPoint.latitude, endPoint.longitude], {
        radius: 8,
        color: '#FFFFFF',
        weight: 3,
        fillColor: COLORS.danger,
        fillOpacity: 1,
      })
        .bindPopup('Finish')
        .addTo(group);
    }

    if (userLocation) {
      L.circleMarker([userLocation.latitude, userLocation.longitude], {
        radius: 18,
        color: COLORS.lime,
        weight: 1.5,
        fillColor: COLORS.lime,
        fillOpacity: 0.25,
      }).addTo(group);

      L.circleMarker([userLocation.latitude, userLocation.longitude], {
        radius: 7,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: isDark ? COLORS.lime : COLORS.forest,
        fillOpacity: 1,
      })
        .bindPopup('Your location')
        .addTo(group);
    }
  }, [waypoints, startPoint, summitPoint, endPoint, userLocation, isDark]);

  return (
    <View style={[styles.wrap, { backgroundColor: isDark ? '#0b0d0c' : '#ECEFE7' }]}>
      <div ref={containerRef} style={{ width: '100%', height: '100%', zIndex: 0 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});
