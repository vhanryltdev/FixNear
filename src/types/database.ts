/**
 * FixNear Database Schema Types
 * Corresponds to Supabase PostgreSQL tables
 */

export type AccountType = 'Customer' | 'Service Provider' | 'Administrator';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type BookingStatus = 'upcoming' | 'completed' | 'cancelled';

export interface Profile {
  id: string; // UUID linked to auth.users
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  avatar_url?: string | null;
  account_type: AccountType;
  is_available?: boolean;
  last_seen_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProviderDetail {
  id: string; // UUID
  user_id: string; // references profiles(id)
  business_name?: string | null;
  description?: string | null;
  service_area?: string | null;
  approval_status: ApprovalStatus;
  service_category_id?: string | null;
  primary_service_area?: import('@/lib/service-area').ServiceArea | null;
  service_areas?: import('@/lib/service-area').ServiceArea[];
  home_service?: boolean;
  shop_service?: boolean;
  store_location?: import('@/lib/provider-onboarding').StorePoint | null;
  onboarding_completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string; // e.g. 'cars', 'appliances', 'home', etc.
  name: string;
  description?: string | null;
  icon?: string | null;
}

export interface Service {
  id: string; // UUID
  provider_id: string; // references profiles(id)
  category_id: string; // references categories(id)
  title: string;
  description?: string | null;
  price: number;
  availability_status: 'available' | 'busy' | 'unavailable';
  created_at: string;
}

export interface BookingRecord {
  id: string; // UUID
  customer_id: string; // references profiles(id)
  provider_id: string; // references profiles(id)
  service_id?: string | null; // references services(id)
  booking_date: string;
  booking_time?: string | null;
  status: BookingStatus;
  total_price?: number | null;
  notes?: string | null;
  created_at: string;
}

export interface Review {
  id: string; // UUID
  booking_id: string; // references bookings(id)
  customer_id: string; // references profiles(id)
  provider_id: string; // references profiles(id)
  rating: number; // 1 to 5
  comment?: string | null;
  created_at: string;
}

export interface PortfolioPostRecord {
  id: string; // UUID
  provider_id: string;
  title: string;
  description?: string | null;
  category_id?: string | null;
  image_url: string;
  before_image_url?: string | null;
  likes_count: number;
  created_at: string;
}

export interface FavoriteRecord {
  id: string;
  customer_id: string;
  provider_id: string;
  created_at: string;
}

export interface ConversationRecord {
  id: string;
  customer_id: string;
  provider_id: string;
  last_message?: string | null;
  last_message_time?: string | null;
  created_at: string;
}

export interface MessageRecord {
  id: string;
  conversation_id: string;
  sender_id: string;
  text: string;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  is_read: boolean;
  created_at: string;
}


