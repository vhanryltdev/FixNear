// Mock data for professional activity feed & portfolio posts
// Features real service work pictures and rich metadata

import { ProfessionalPost } from '@/types/post';
import { SERVICE_PHOTOS, CATEGORY_IMAGES } from '@/constants/service-images';

export const MOCK_POSTS: ProfessionalPost[] = [
  {
    id: 'post-1',
    providerId: 'p-1',
    title: 'Commercial HVAC Split-System Overhaul',
    description:
      'Diagnosed refrigerant leak, replaced expansion valve, and performed full coil deep cleaning. System cooling restored from 85°F to a crisp 68°F.',
    imageUrl: SERVICE_PHOTOS.acRepair,
    date: 'Yesterday',
    providerName: 'Marcus Vance',
    providerInitials: 'MV',
    providerAvatarColor: '#2563EB',
    providerAvatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
    providerSpecialization: 'Master HVAC & Plumbing',
    likeCount: 24,
    commentCount: 5,
    category: 'ac',
  },
  {
    id: 'post-2',
    providerId: 'p-2',
    title: 'Yamaha MT-07 Clutch & Chain Replacement',
    description:
      'Fitted heavy-duty clutch plates, replaced worn sprocket set, and adjusted throttle cables. Road tested with smooth power delivery.',
    imageUrl: CATEGORY_IMAGES.motorcycles,
    date: '3 days ago',
    providerName: 'David Chen',
    providerInitials: 'DC',
    providerAvatarColor: '#0D9488',
    providerAvatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    providerSpecialization: 'Motorcycle & Engine Specialist',
    likeCount: 38,
    commentCount: 8,
    category: 'motorcycles',
  },
  {
    id: 'post-3',
    providerId: 'p-3',
    title: 'Modern Kitchen Pipe Relocation & Filtration',
    description:
      'Installed reverse osmosis water filtration system and modern black matte faucet fittings. Tested for pressure and zero leaks.',
    imageUrl: SERVICE_PHOTOS.plumbing,
    date: '5 days ago',
    providerName: 'Carlos Mendez',
    providerInitials: 'CM',
    providerAvatarColor: '#7C3AED',
    providerAvatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80',
    providerSpecialization: 'Residential Plumbing Pro',
    likeCount: 19,
    commentCount: 3,
    category: 'home',
  },
  {
    id: 'post-4',
    providerId: 'p-4',
    title: 'Custom Gaming Rig Liquid Cooling Loop',
    description:
      'Complete thermal overhaul for high-end workstation. Replaced noisy fans with custom hard-tubing loop; reduced load temps by 22°C.',
    imageUrl: CATEGORY_IMAGES.computers,
    date: '1 week ago',
    providerName: 'Elena Rostova',
    providerInitials: 'ER',
    providerAvatarColor: '#EA580C',
    providerAvatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
    providerSpecialization: 'Hardware Engineer & IT Tech',
    likeCount: 52,
    commentCount: 12,
    category: 'computers',
  },
  {
    id: 'post-5',
    providerId: 'p-5',
    title: 'Inverter Refrigerator Compressor Repair',
    description:
      'Diagnosed failing starter relay on dual-door smart fridge. Replaced OEM part, recharged eco-friendly coolant, and verified temperature freeze cycle.',
    imageUrl: SERVICE_PHOTOS.refrigerator,
    date: '2 weeks ago',
    providerName: 'Samuel Okonjo',
    providerInitials: 'SO',
    providerAvatarColor: '#0284C7',
    providerAvatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=256&q=80',
    providerSpecialization: 'Appliance Repair Specialist',
    likeCount: 15,
    commentCount: 2,
    category: 'appliances',
  },
];
