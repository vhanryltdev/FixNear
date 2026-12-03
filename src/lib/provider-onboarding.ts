import { sanitizeArea } from './service-area.ts';
import type { ServiceArea } from './service-area';

export interface StorePoint { latitude: number; longitude: number }
export interface ProviderOnboarding {
  businessName: string;
  category: string;
  description: string;
  homeService: boolean;
  shopService: boolean;
  primaryArea: ServiceArea | null;
  coverage: ServiceArea[];
  store: StorePoint | null;
}
export const providerCategories = [
  ['cars', 'Cars & Automotive'], ['motorcycles', 'Motorcycles'], ['appliances', 'Appliances'],
  ['home', 'Home & House'], ['electronics', 'Electronics'], ['computers', 'PC & Computers'],
] as const;
export const emptyProviderOnboarding = (): ProviderOnboarding => ({
  businessName: '', category: '', description: '', homeService: true, shopService: false,
  primaryArea: null, coverage: [], store: null,
});
export function isStorePoint(value: unknown): value is StorePoint {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  return typeof p.latitude === 'number' && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90
    && typeof p.longitude === 'number' && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180;
}
export function providerOnboardingError(value: ProviderOnboarding): string | null {
  if (!value.businessName.trim() || value.businessName.trim().length > 160) return 'Enter a business or trade name (up to 160 characters).';
  if (!providerCategories.some(([code]) => code === value.category)) return 'Select a service category.';
  if (!value.description.trim() || value.description.length > 2000) return 'Describe your services (up to 2,000 characters).';
  if (!value.homeService && !value.shopService) return 'Select home service, store service, or both.';
  if (!sanitizeArea(value.primaryArea)) return 'Confirm your business service area.';
  if (!value.coverage.length || value.coverage.length > 30 || value.coverage.some(area => !sanitizeArea(area))) return 'Select between 1 and 30 supported service areas.';
  if (value.shopService && !isStorePoint(value.store)) return 'Confirm a valid public store location on the map.';
  return null;
}
export function providerOnboardingPayload(value: ProviderOnboarding) {
  const error = providerOnboardingError(value);
  if (error) throw new Error(error);
  return { version: 1, business_name: value.businessName.trim(), category: value.category,
    description: value.description.trim(), home_service: value.homeService, shop_service: value.shopService,
    primary_service_area: sanitizeArea(value.primaryArea), service_areas: value.coverage.map(sanitizeArea),
    store_location: value.shopService && value.store ? { latitude: value.store.latitude, longitude: value.store.longitude } : null };
}

const maxMercatorLatitude = 85.05112878;
export function pointToWorld(point: StorePoint, zoom: number) {
  const size = 256 * 2 ** zoom;
  const latitude = Math.max(-maxMercatorLatitude, Math.min(maxMercatorLatitude, point.latitude));
  const sin = Math.sin(latitude * Math.PI / 180);
  return { x: (point.longitude + 180) / 360 * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}
export function worldToPoint(x: number, y: number, zoom: number): StorePoint {
  const size = 256 * 2 ** zoom;
  const n = Math.PI - 2 * Math.PI * Math.max(0, Math.min(size, y)) / size;
  return { longitude: ((x / size * 360) % 360 + 360) % 360 - 180,
    latitude: 180 / Math.PI * Math.atan(Math.sinh(n)) };
}
