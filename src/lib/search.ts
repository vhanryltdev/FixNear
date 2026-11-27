import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { MOCK_PROVIDERS, SERVICE_CATEGORIES } from '@/constants/mock-data';
import { RECOMMENDED_SERVICES, RecommendedService } from '@/constants/service-images';
import { ServiceProvider } from '@/types/provider';

export interface ProblemMatchRule {
  id: string;
  label: string;
  keywords: string[];
  categoryId: ServiceProvider['category'];
  categoryTitle: string;
  suggestedService: string;
}

export const COMMON_PROBLEMS: ProblemMatchRule[] = [
  {
    id: 'prob-ac',
    label: 'Aircon not cooling',
    keywords: ['ac', 'aircon', 'air con', 'cooling', 'cool', 'warm', 'hvac', 'freon', 'refrigerant', 'leak'],
    categoryId: 'ac',
    categoryTitle: 'Air Conditioning',
    suggestedService: 'Aircon Deep Cleaning & Inspection',
  },
  {
    id: 'prob-car',
    label: "Car won't start",
    keywords: ['car', 'engine', 'battery', 'starter', 'brake', 'brakes', 'oil', 'auto', 'automotive', 'vehicle'],
    categoryId: 'cars',
    categoryTitle: 'Cars & Automotive',
    suggestedService: 'Automotive Diagnostics & Repair',
  },
  {
    id: 'prob-moto',
    label: 'Motorcycle engine problem',
    keywords: ['motorcycle', 'bike', 'moto', 'chain', 'clutch', 'scooter', 'tire', 'spark plug'],
    categoryId: 'motorcycles',
    categoryTitle: 'Motorcycles',
    suggestedService: 'Motorcycle Full Maintenance & Oil',
  },
  {
    id: 'prob-washer',
    label: 'Washing machine not working',
    keywords: ['washing', 'washer', 'dryer', 'fridge', 'refrigerator', 'appliance', 'spin', 'drain'],
    categoryId: 'appliances',
    categoryTitle: 'Appliances',
    suggestedService: 'Appliance Diagnostic & Repair',
  },
  {
    id: 'prob-faucet',
    label: 'Leaking faucet',
    keywords: ['leak', 'leaking', 'faucet', 'pipe', 'plumbing', 'plumber', 'sink', 'toilet', 'clog', 'drain', 'water'],
    categoryId: 'plumbing',
    categoryTitle: 'Plumbing',
    suggestedService: 'Plumbing Leak & Pipe Repair',
  },
  {
    id: 'prob-elec',
    label: 'Electrical problem',
    keywords: ['electric', 'electrical', 'outlet', 'breaker', 'wiring', 'light', 'power', 'short', 'switch'],
    categoryId: 'electrical',
    categoryTitle: 'Electrical',
    suggestedService: 'Electrical Inspection & Wiring',
  },
  {
    id: 'prob-pc',
    label: 'Computer running slowly',
    keywords: ['computer', 'pc', 'laptop', 'slow', 'virus', 'ssd', 'ram', 'windows', 'mac', 'boot'],
    categoryId: 'computers',
    categoryTitle: 'PC & Computers',
    suggestedService: 'PC Tune-Up & Hardware Upgrade',
  },
  {
    id: 'prob-phone',
    label: 'Broken phone screen',
    keywords: ['phone', 'screen', 'cracked', 'tv', 'television', 'speaker', 'console', 'electronics', 'hdmi'],
    categoryId: 'electronics',
    categoryTitle: 'Electronics',
    suggestedService: 'Screen & Electronics Repair',
  },
];

export const POPULAR_SEARCHES = [
  'Aircon Repair',
  'House Cleaning',
  'Plumbing',
  'Electrical Repair',
  'Car Repair',
  'Motorcycle Repair',
  'Computer Repair',
  'Appliance Repair',
];

export function matchProblemToCategory(description: string): ProblemMatchRule | null {
  const normalized = description.trim().toLowerCase();
  if (!normalized) return null;

  let bestRule: ProblemMatchRule | null = null;
  let bestScore = 0;

  for (const rule of COMMON_PROBLEMS) {
    let score = 0;
    if (normalized.includes(rule.label.toLowerCase())) {
      score += 5;
    }
    for (const kw of rule.keywords) {
      if (normalized.includes(kw)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  return bestRule;
}

export interface SearchFilters {
  category: string; // 'all' or category key
  minRating: number; // 0, 4.0, 4.5, 4.8
  availability: 'all' | 'Available Now' | 'Available Today';
  verifiedOnly: boolean;
  maxHourlyRate: number | null;
  sortBy: 'relevance' | 'highest_rated' | 'lowest_price';
}

export interface SearchResults {
  providers: ServiceProvider[];
  services: RecommendedService[];
  matchedProblem: ProblemMatchRule | null;
  source: 'supabase' | 'demo';
  error: string | null;
}

function parseNumericPrice(priceStr: string): number {
  const match = priceStr.match(/\d+/);
  return match ? parseInt(match[0], 10) : 999;
}

function categoryAliases(cat: string): string[] {
  if (cat === 'home') return ['home', 'plumbing', 'electrical'];
  if (cat === 'appliances') return ['appliances', 'appliance', 'ac'];
  return [cat];
}

export async function performMarketplaceSearch(
  query: string,
  filters: SearchFilters
): Promise<SearchResults> {
  const q = query.trim().toLowerCase();
  const matchedProblem = q.length >= 3 ? matchProblemToCategory(q) : null;

  let providers: ServiceProvider[] = [...MOCK_PROVIDERS];
  let source: 'supabase' | 'demo' = 'demo';
  let dbError: string | null = null;

  // Query live Supabase when configured
  if (isSupabaseConfigured) {
    try {
      let supaQuery = supabase
        .from('provider_details')
        .select(
          `
          id,
          user_id,
          business_name,
          specialization,
          description,
          service_area,
          hourly_rate,
          is_available_now,
          approval_status,
          profiles!inner (
            id,
            first_name,
            last_name,
            avatar_url,
            is_verified,
            rating,
            review_count,
            completed_jobs
          )
        `
        )
        .eq('approval_status', 'approved');

      if (q.length > 0) {
        supaQuery = supaQuery.or(
          `business_name.ilike.%${q}%,specialization.ilike.%${q}%,service_area.ilike.%${q}%,description.ilike.%${q}%`
        );
      }

      const { data, error } = await supaQuery.limit(30);

      if (error) {
        dbError = error.message;
      } else if (data && data.length > 0) {
        source = 'supabase';
        providers = data.map((row: any) => {
          const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
          const fullName = `${prof?.first_name || ''} ${prof?.last_name || ''}`.trim() || row.business_name || 'Service Pro';
          const initials = fullName
            .split(' ')
            .filter(Boolean)
            .map((p: string) => p[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();
          return {
            id: row.user_id || row.id,
            name: fullName,
            category: 'home',
            specialization: row.specialization || row.business_name || 'Verified Specialist',
            rating: Number(prof?.rating ?? 4.9),
            reviewCount: Number(prof?.review_count ?? 0),
            completedJobs: Number(prof?.completed_jobs ?? 0),
            location: row.service_area || 'Metro Area',
            distance: row.service_area || 'Nearby',
            hourlyRate: row.hourly_rate || '$50/hr',
            availability: row.is_available_now ? 'Available Now' : 'Available Today',
            initials: initials || 'FN',
            verified: Boolean(prof?.is_verified),
            avatarColor: '#2563EB',
            avatarUrl: prof?.avatar_url || undefined,
            bio: row.description || undefined,
          };
        });
      }
    } catch (err: any) {
      dbError = err?.message || 'Unable to reach database';
    }
  }

  // Apply text search & filters
  const allowedCategories =
    filters.category !== 'all' ? categoryAliases(filters.category) : null;

  const filteredProviders = providers.filter((p) => {
    if (allowedCategories && !allowedCategories.includes(p.category)) {
      return false;
    }
    if (filters.minRating > 0 && p.rating < filters.minRating) {
      return false;
    }
    if (filters.availability !== 'all' && p.availability !== filters.availability) {
      return false;
    }
    if (filters.verifiedOnly && !p.verified) {
      return false;
    }
    if (filters.maxHourlyRate !== null && parseNumericPrice(p.hourlyRate) > filters.maxHourlyRate) {
      return false;
    }
    if (q.length > 0 && source === 'demo') {
      const catMeta = SERVICE_CATEGORIES[p.category];
      const matchesText =
        p.name.toLowerCase().includes(q) ||
        p.specialization.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (catMeta && catMeta.title.toLowerCase().includes(q)) ||
        (matchedProblem && categoryAliases(matchedProblem.categoryId).includes(p.category));
      if (!matchesText) return false;
    }
    return true;
  });

  // Sort providers
  if (filters.sortBy === 'highest_rated') {
    filteredProviders.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  } else if (filters.sortBy === 'lowest_price') {
    filteredProviders.sort((a, b) => parseNumericPrice(a.hourlyRate) - parseNumericPrice(b.hourlyRate));
  }

  // Filter recommended services as well
  const filteredServices = RECOMMENDED_SERVICES.filter((srv) => {
    if (allowedCategories && !allowedCategories.includes(srv.category)) {
      return false;
    }
    if (filters.minRating > 0 && srv.rating < filters.minRating) {
      return false;
    }
    if (q.length > 0) {
      const matchesSrv =
        srv.name.toLowerCase().includes(q) ||
        srv.providerName.toLowerCase().includes(q) ||
        srv.category.toLowerCase().includes(q) ||
        (matchedProblem && categoryAliases(matchedProblem.categoryId).includes(srv.category));
      if (!matchesSrv) return false;
    }
    return true;
  });

  return {
    providers: filteredProviders,
    services: filteredServices,
    matchedProblem,
    source,
    error: dbError,
  };
}
