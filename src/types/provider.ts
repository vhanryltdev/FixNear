/**
 * Service Provider data structure for FixNear
 */
export interface ServiceProvider {
  id: string;
  name: string;
  category: 'plumbing' | 'electrical' | 'appliance' | 'ac' | 'cars' | 'appliances' | 'home' | 'motorcycles' | 'electronics' | 'computers';
  specialization: string;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  location: string;
  distance: string;
  hourlyRate: string;
  availability: 'Available Today' | 'Available Now' | 'Next Day';
  initials: string;
  verified: boolean;
  avatarColor: string;
  avatarUrl?: string;
  bio?: string;
  isFavorite?: boolean;
}

export interface ServiceCategoryMeta {
  id: string;
  title: string;
  description: string;
}
