import * as Location from 'expo-location';
import { Platform } from 'react-native';
import type { AddressHints } from './psgc';

export async function detectLocation(signal: AbortSignal): Promise<AddressHints> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !window.isSecureContext || !navigator.geolocation) {
      throw new Error('GPS needs HTTPS (or localhost) and a supported browser. Choose your area manually.');
    }
    const point = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, error => reject(new Error(error.code === 1
        ? 'Location permission was denied. Enable it in browser settings or choose your area manually.'
        : 'Location is unavailable. Try again or choose your area manually.')),
      { enableHighAccuracy: false, maximumAge: 0, timeout: 15000 });
    });
    if (signal.aborted) throw new Error('Location detection was cancelled.');
    // Only live, permission-authorized device coordinates are sent. Never use IP fallback.
    const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${point.coords.latitude}&longitude=${point.coords.longitude}&localityLanguage=en`, { signal });
    if (!response.ok) throw new Error('GPS was detected, but the address service is unavailable. Choose your area manually.');
    const address: { countryCode?: string; city?: string; locality?: string; principalSubdivision?: string } = await response.json();
    return { countryCode: address.countryCode, city: address.city, province: address.principalSubdivision,
      region: address.principalSubdivision, barangay: address.locality };
  }
  const permission = await Location.requestForegroundPermissionsAsync();
  if (signal.aborted) throw new Error('Location detection was cancelled.');
  if (permission.status !== 'granted') throw new Error('Location permission was denied. Enable it in Settings or choose your area manually.');
  const enabled = await Location.hasServicesEnabledAsync();
  if (!enabled) throw new Error('Location services are switched off. Enable GPS or choose your area manually.');
  const point = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  if (signal.aborted) throw new Error('Location detection was cancelled.');
  const addresses = await Location.reverseGeocodeAsync(point.coords);
  if (signal.aborted) throw new Error('Location detection was cancelled.');
  const address = addresses[0];
  if (!address) throw new Error('GPS was detected, but no address was returned. Choose your area manually.');
  return { countryCode: address.isoCountryCode, region: address.region, province: address.subregion,
    city: address.city, barangay: address.district };
}
