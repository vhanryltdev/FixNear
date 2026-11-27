// FixNear Professional Service Photography & Image Assets
// High-resolution, optimized image URLs curated for local services marketplace
// with robust base64 fallback to ensure offline/error safety.

export const FALLBACK_IMAGE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

// 6 Core Categories Photography
export const CATEGORY_IMAGES = {
  cars: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=600&q=80', // Mechanic working on engine
  appliances: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80', // Appliance repair technician
  home: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&q=80', // Home renovation / tools
  motorcycles: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80', // Motorcycle workshop
  electronics: 'https://images.unsplash.com/photo-1597733336794-12d05021d510?auto=format&fit=crop&w=600&q=80', // Electronics motherboard repair
  computers: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=600&q=80', // PC hardware diagnostics
};

// Popular Services Photography
export const SERVICE_PHOTOS = {
  cleaning: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&q=80',
  acRepair: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80',
  plumbing: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=600&q=80',
  electrical: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=600&q=80',
  washingMachine: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=600&q=80',
  refrigerator: 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?auto=format&fit=crop&w=600&q=80',
  motorcycle: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=600&q=80',
  computer: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=600&q=80',
  carMaintenance: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=600&q=80',
};

// Promotional Banners Photography & Content
export const PROMO_BANNERS = [
  {
    id: 'promo-ac',
    title: 'AC Not Cooling?',
    subtitle: "We'll fix it fast with certified HVAC technicians",
    cta: 'Book AC Repair',
    category: 'ac',
    imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80',
    tag: 'Same Day Service',
  },
  {
    id: 'promo-motorcycle',
    title: 'Motorcycle Problems?',
    subtitle: 'Find trusted mechanics near you for tune-ups & repairs',
    cta: 'Find Mechanics',
    category: 'motorcycles',
    imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
    tag: 'Top Rated',
  },
  {
    id: 'promo-home',
    title: 'Home Repairs Made Easy',
    subtitle: 'Plumbing, electrical & handyman work with transparent pricing',
    cta: 'Explore Services',
    category: 'home',
    imageUrl: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80',
    tag: 'Verified Pros',
  },
  {
    id: 'promo-pc',
    title: 'Computer Not Working?',
    subtitle: 'Hardware diagnostics, OS repair & component upgrades',
    cta: 'Get Tech Help',
    category: 'computers',
    imageUrl: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=800&q=80',
    tag: 'Fast Turnaround',
  },
];

// Recommended Services Data with Genuine Pricing & Ratings
export interface RecommendedService {
  id: string;
  name: string;
  category: string;
  imageUrl: string;
  startingPrice: string;
  rating: number;
  reviewCount: number;
  duration: string;
  verified: boolean;
  providerId: string;
  providerName: string;
  providerSpecialty?: string;
  providerAvatarUrl?: string;
  providerInitials?: string;
}

export const RECOMMENDED_SERVICES: RecommendedService[] = [
  {
    id: 'rec-1',
    name: 'Aircon Deep Cleaning & Inspection',
    category: 'ac',
    imageUrl: SERVICE_PHOTOS.acRepair,
    startingPrice: '$45',
    rating: 4.9,
    reviewCount: 168,
    duration: '1 - 2 hrs',
    verified: true,
    providerId: 'p-1',
    providerName: 'Marcus Vance',
    providerSpecialty: 'Master HVAC & Plumbing',
    providerAvatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
    providerInitials: 'MV',
  },
  {
    id: 'rec-2',
    name: 'Motorcycle Full Maintenance & Oil',
    category: 'motorcycles',
    imageUrl: SERVICE_PHOTOS.motorcycle,
    startingPrice: '$35',
    rating: 4.8,
    reviewCount: 94,
    duration: '45 mins',
    verified: true,
    providerId: 'p-2',
    providerName: 'David Chen',
    providerSpecialty: 'Motorcycle & Engine Specialist',
    providerAvatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    providerInitials: 'DC',
  },
  {
    id: 'rec-3',
    name: 'Complete House Sanitizing & Cleaning',
    category: 'home',
    imageUrl: SERVICE_PHOTOS.cleaning,
    startingPrice: '$80',
    rating: 5.0,
    reviewCount: 220,
    duration: '2 - 3 hrs',
    verified: true,
    providerId: 'p-3',
    providerName: 'Carlos Mendez',
    providerSpecialty: 'Residential Cleaning Pro',
    providerAvatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80',
    providerInitials: 'CM',
  },
  {
    id: 'rec-4',
    name: 'Laptop Hardware & Screen Repair',
    category: 'computers',
    imageUrl: SERVICE_PHOTOS.computer,
    startingPrice: '$50',
    rating: 4.9,
    reviewCount: 135,
    duration: '1 - 3 hrs',
    verified: true,
    providerId: 'p-4',
    providerName: 'Elena Rostova',
    providerSpecialty: 'Hardware Engineer & IT Tech',
    providerAvatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
    providerInitials: 'ER',
  },
];

// Backward-compatible SERVICE_IMAGES record
export type ServiceCategoryKey =
  | 'cars'
  | 'appliances'
  | 'home'
  | 'motorcycles'
  | 'electronics'
  | 'computers'
  | 'plumbing'
  | 'electrical'
  | 'appliance'
  | 'ac';

export const SERVICE_IMAGES: Record<ServiceCategoryKey, { uri: string }> = {
  cars: { uri: CATEGORY_IMAGES.cars },
  appliances: { uri: CATEGORY_IMAGES.appliances },
  home: { uri: CATEGORY_IMAGES.home },
  motorcycles: { uri: CATEGORY_IMAGES.motorcycles },
  electronics: { uri: CATEGORY_IMAGES.electronics },
  computers: { uri: CATEGORY_IMAGES.computers },
  plumbing: { uri: SERVICE_PHOTOS.plumbing },
  electrical: { uri: SERVICE_PHOTOS.electrical },
  appliance: { uri: SERVICE_PHOTOS.washingMachine },
  ac: { uri: SERVICE_PHOTOS.acRepair },
};
