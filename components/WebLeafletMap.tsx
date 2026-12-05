// components/WebLeafletMap.tsx — Native fallback (react-native-maps is used on iOS/Android)
import type { GeoPoint } from '@/lib/utils/geo';

export interface WebLeafletMapProps {
  center: { latitude: number; longitude: number };
  zoom?: number;
  userLocation?: { latitude: number; longitude: number } | null;
  waypoints?: GeoPoint[];
  startPoint?: { latitude: number; longitude: number } | null;
  summitPoint?: { latitude: number; longitude: number } | null;
  endPoint?: { latitude: number; longitude: number } | null;
  isDark?: boolean;
}

export default function WebLeafletMap(_props: Readonly<WebLeafletMapProps>) {
  return null;
}
