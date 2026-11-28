import AsyncStorage from '@react-native-async-storage/async-storage';
import dataset from '@/data/psgc/index.json';
import sipalay from '@/data/psgc/sipalay.json';
import { resolveAreaHints } from './service-area';
import type { Place, ServiceArea, AddressHints } from './service-area';
export type { AddressHints } from './service-area';

export interface AdministrativeArea extends Place { independent: boolean }
export interface Region extends Place { provinces: Place[]; independent: (Place & { type: string })[] }
export interface City extends Place { type: string; barangays: [string, string, string?][] }
export interface AreaData extends Place { kind: string; cities: City[] }
export const regions: Region[] = dataset.regions;
const base = 'https://cdn.jsdelivr.net/gh/Tenasia/ph-psgc@2026-Q2/psgc';
const memory = new Map<string, Promise<AreaData>>();
export function administrativeAreas(region: Region): AdministrativeArea[] {
  return [...region.provinces.map(p => ({ ...p, independent: false })),
    ...region.independent.map(p => ({ ...p, independent: true }))].sort((a,b) => a.name.localeCompare(b.name));
}
function validData(data: AreaData, code: string): boolean {
  return data?.code === code && Array.isArray(data.cities) && data.cities.every(city =>
    /^\d{10}$/.test(city.code) && typeof city.name === 'string' && Array.isArray(city.barangays) &&
    city.barangays.every(b => /^\d{10}$/.test(b[0]) && typeof b[1] === 'string'));
}
export function loadArea(code: string): Promise<AreaData> {
  if (!/^\d{10}$/.test(code)) return Promise.reject(new Error('Invalid administrative area.'));
  const existing = memory.get(code);
  if (existing) return existing;
  const task = (async () => {
    const key = `fixnear:psgc:2026-Q2:${code}`;
    try {
      const stored = await AsyncStorage.getItem(key);
      if (stored) { const data = JSON.parse(stored); if (validData(data, code)) return data as AreaData; }
    } catch { /* Cache failure must not block selection. */ }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(`${base}/areas/${code}.json`, { signal: controller.signal });
      if (!response.ok) throw new Error('Location records are unavailable. Please retry.');
      const data = await response.json() as AreaData;
      if (code === sipalay.province.code) {
        const city = data.cities.find(item => item.code === sipalay.city.code);
        if (city) city.barangays = sipalay.barangays.map(item => [item[0], item[1]]);
      }
      if (!validData(data, code)) throw new Error('The location dataset returned invalid records.');
      void AsyncStorage.setItem(key, JSON.stringify(data)).catch(() => {});
      return data;
    } finally { clearTimeout(timeout); }
  })();
  memory.set(code, task);
  void task.catch(() => memory.delete(code));
  return task;
}

/** Exact normalized matches only. Uncertain fields remain for the user to select. */
export async function resolveAddress(hints: AddressHints): Promise<Partial<ServiceArea>> {
  return resolveAreaHints(hints, regions, loadArea);
}
