// Service item type used across the app
import type { LucideIcon } from 'lucide-react-native';

export type ServiceCategoryKey = 'cars' | 'appliances' | 'home' | 'motorcycles' | 'electronics' | 'computers';

export interface ServiceItem {
  id: string; // matches keys like 'cars', 'electronics', etc.
  name: string;
  description?: string;
  icon: LucideIcon; // LucideIcon component type
  iconColor?: string; // background tint for the icon area
}
