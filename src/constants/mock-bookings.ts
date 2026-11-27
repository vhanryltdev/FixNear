export interface Booking {
  id: string;
  service: string;
  provider: string;
  providerInitials: string;
  providerAvatarColor: string;
  date: string; // human-readable, e.g. 'Dec 15, 2026 at 10:30 AM'
  location: string;
  reference: string;
  status: 'upcoming' | 'completed' | 'cancelled';
  notes?: string;
  categoryIcon: string;
}

export const MOCK_BOOKINGS: Booking[] = [
  {
    id: 'b1',
    service: 'Plumbing Repair',
    provider: 'Marcus Vance',
    providerInitials: 'MV',
    providerAvatarColor: '#2563EB',
    date: 'Dec 15, 2026 at 10:30 AM',
    location: '42 Oak Street, Makati City',
    reference: 'REF-001-2026',
    status: 'upcoming',
    notes: 'Fix leaking pipe under kitchen sink.',
    categoryIcon: 'Wrench',
  },
  {
    id: 'b2',
    service: 'Electrical Wiring',
    provider: 'Sarah Jenkins',
    providerInitials: 'SJ',
    providerAvatarColor: '#7C3AED',
    date: 'Jan 8, 2027 at 2:00 PM',
    location: '10 Rizal Ave, BGC',
    reference: 'REF-002-2026',
    status: 'upcoming',
    notes: 'Install additional power outlets in home office.',
    categoryIcon: 'Zap',
  },
  {
    id: 'b3',
    service: 'Air Conditioning Service',
    provider: 'Lucas Bennett',
    providerInitials: 'LB',
    providerAvatarColor: '#0891B2',
    date: 'Feb 20, 2027 at 9:00 AM',
    location: '88 Coral Drive, Pasig City',
    reference: 'REF-003-2026',
    status: 'upcoming',
    notes: 'Annual AC maintenance and filter replacement.',
    categoryIcon: 'Wind',
  },
  {
    id: 'b4',
    service: 'Appliance Repair',
    provider: 'Elena Rostova',
    providerInitials: 'ER',
    providerAvatarColor: '#16A34A',
    date: 'Oct 5, 2026 at 11:00 AM',
    location: '17 Mango Lane, Quezon City',
    reference: 'REF-004-2026',
    status: 'completed',
    notes: 'Washing machine drum replacement — resolved successfully.',
    categoryIcon: 'Settings',
  },
  {
    id: 'b5',
    service: 'Car Engine Tune-Up',
    provider: 'James Morales',
    providerInitials: 'JM',
    providerAvatarColor: '#B45309',
    date: 'Sep 18, 2026 at 3:00 PM',
    location: 'J & M Auto Shop, Mandaluyong',
    reference: 'REF-005-2026',
    status: 'completed',
    categoryIcon: 'Car',
  },
  {
    id: 'b6',
    service: 'Laptop Screen Replacement',
    provider: 'Nadia Cruz',
    providerInitials: 'NC',
    providerAvatarColor: '#DB2777',
    date: 'Aug 30, 2026 at 1:00 PM',
    location: 'TechFix Center, Ermita',
    reference: 'REF-006-2026',
    status: 'completed',
    notes: 'Replaced cracked 15" display, works perfectly.',
    categoryIcon: 'Monitor',
  },
  {
    id: 'b7',
    service: 'Motorcycle Brake Overhaul',
    provider: 'Carlos Reyes',
    providerInitials: 'CR',
    providerAvatarColor: '#0284C7',
    date: 'Jul 12, 2026 at 10:00 AM',
    location: 'South Highway Garage, Paranaque',
    reference: 'REF-007-2026',
    status: 'cancelled',
    notes: 'Customer rescheduled due to heavy rain.',
    categoryIcon: 'Bike',
  },
  {
    id: 'b8',
    service: 'Roof Leak Repair',
    provider: 'David Tan',
    providerInitials: 'DT',
    providerAvatarColor: '#475569',
    date: 'Jun 2, 2026 at 8:30 AM',
    location: '24 Magnolia St, Quezon City',
    reference: 'REF-008-2026',
    status: 'cancelled',
    notes: 'Cancelled by customer — job already resolved.',
    categoryIcon: 'Home',
  },
];
