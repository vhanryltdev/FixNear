export interface Place { code: string; name: string }
export interface ServiceArea {
  region: Place;
  province: Place | null;
  city: Place;
  barangay: Place | null;
  areaCode: string;
}
export interface LocationPreferences {
  selected: ServiceArea | null;
  recent: ServiceArea[];
  saved: ServiceArea[];
}
export const emptyPreferences = (): LocationPreferences => ({ selected: null, recent: [], saved: [] });
export const areaKey = (area: ServiceArea) => area.barangay?.code || area.city.code;
export const areaLabel = (area: ServiceArea | null) => area
  ? [area.barangay?.name, area.city.name].filter(Boolean).join(', ') : 'Select your location';

function isPlace(value: unknown): value is Place {
  return !!value && typeof value === 'object' && 'code' in value && 'name' in value &&
    typeof value.code === 'string' && /^\d{10}$/.test(value.code) &&
    typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 160;
}
/** Whitelist area fields: coordinates and private address fields never enter persistence. */
export function sanitizeArea(value: unknown): ServiceArea | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if (!isPlace(row.region) || !isPlace(row.city) ||
      (row.province !== null && !isPlace(row.province)) ||
      (row.barangay !== null && !isPlace(row.barangay)) ||
      typeof row.areaCode !== 'string' || !/^\d{10}$/.test(row.areaCode)) return null;
  const copy = (p: Place): Place => ({ code: p.code, name: p.name });
  return { region: copy(row.region), province: row.province ? copy(row.province as Place) : null,
    city: copy(row.city), barangay: row.barangay ? copy(row.barangay as Place) : null, areaCode: row.areaCode };
}
export function sanitizePreferences(value: unknown): LocationPreferences {
  const row = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const list = (v: unknown) => Array.isArray(v)
    ? v.map(sanitizeArea).filter((a): a is ServiceArea => a !== null).slice(0, 10) : [];
  return { selected: sanitizeArea(row.selected), recent: list(row.recent), saved: list(row.saved) };
}
export function confirmArea(previous: LocationPreferences, area: ServiceArea, save: boolean): LocationPreferences {
  const clean = sanitizeArea(area);
  if (!clean) throw new Error('Select a valid city or municipality.');
  const prepend = (items: ServiceArea[]) => [clean, ...items.filter(item => areaKey(item) !== areaKey(clean))].slice(0, 10);
  return { selected: clean, recent: prepend(previous.recent), saved: save ? prepend(previous.saved) : previous.saved };
}
export function coversArea(coverage: ServiceArea, selected: ServiceArea): boolean {
  return coverage.region.code === selected.region.code && coverage.city.code === selected.city.code &&
    (!coverage.barangay || coverage.barangay.code === selected.barangay?.code);
}
export function normalizePlaceName(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\([^)]*\)/g, '').replace(/\b(city of|municipality of|province of|barangay|brgy\.?|city|municipality)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export interface AddressHints { countryCode?: string | null; region?: string | null; province?: string | null; city?: string | null; barangay?: string | null }
interface GeographicRegion extends Place { provinces: Place[]; independent: Place[] }
interface GeographicArea { cities: (Place & { barangays: [string, string, string?][] })[] }
export async function resolveAreaHints(hints: AddressHints, index: GeographicRegion[], load: (code: string) => Promise<GeographicArea>): Promise<Partial<ServiceArea>> {
  if (hints.countryCode?.toUpperCase() !== 'PH') throw new Error('Choose a Philippine service area manually.');
  const matches = (a: string, b?: string | null) => !!b && normalizePlaceName(a) === normalizePlaceName(b);
  const provinceMatches = index.flatMap(region => region.provinces.map(area => ({ region, area })))
    .filter(item => [hints.province, hints.region].some(name => matches(item.area.name, name)));
  const regionMatch = index.find(r => [r.name, ...Array.from(r.name.matchAll(/\(([^)]+)\)/g), item => item[1])]
    .some(name => matches(name, hints.region))) ||
    (hints.region && normalizePlaceName(hints.region) === 'metromanila' ? index.find(r => r.code === '1300000000') : undefined);
  // A known province disambiguates names shared by an independent city and a municipality.
  if (provinceMatches.length === 1) {
    const match = provinceMatches[0];
    const data = await load(match.area.code);
    const cities = data.cities.filter(city => matches(city.name, hints.city));
    if (cities.length === 1) return complete(match.region, match.area, match.area.code, cities[0]);
  }
  const independent = index.flatMap(region => region.independent.map(area => ({ region, area })))
    .filter(item => !!(regionMatch || provinceMatches.length === 1) && matches(item.area.name, hints.city) && (!regionMatch || regionMatch.code === item.region.code) &&
      (!provinceMatches.length || provinceMatches.some(p => p.region.code === item.region.code)));
  if (independent.length === 1) {
    const match = independent[0];
    const data = await load(match.area.code);
    const cities = data.cities.filter(city => matches(city.name, hints.city));
    if (cities.length === 1) return complete(match.region, null, match.area.code, cities[0]);
  }
  if (provinceMatches.length === 1) return { region: provinceMatches[0].region, province: provinceMatches[0].area, areaCode: provinceMatches[0].area.code };
  return regionMatch ? { region: regionMatch } : {};

  function complete(region: Place, province: Place | null, areaCode: string, city: GeographicArea['cities'][number]): ServiceArea {
    const barangays = city.barangays.filter(b => matches(b[1], hints.barangay));
    return { region: { code: region.code, name: region.name }, province, areaCode, city: { code: city.code, name: city.name },
      barangay: barangays.length === 1 ? { code: barangays[0][0], name: barangays[0][1] } : null };
  }
}
