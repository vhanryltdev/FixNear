export interface ChatMessage {
  id: string;
  text: string;
  fromMe: boolean;
  time: string;
}

export interface Conversation {
  id: string;
  providerId: string;
  name: string;
  specialization: string;
  lastMessage: string;
  timestamp: string;
  unread: boolean;
  unreadCount?: number;
  isOnline: boolean;
  avatarColor: string;
  initials: string;
  messages: ChatMessage[];
}

export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 'c1',
    providerId: 'p-car-1',
    name: 'Marcus Vance',
    specialization: 'Car Mechanic',
    lastMessage: 'Sure, I can start tomorrow morning.',
    timestamp: '2h ago',
    unread: true,
    unreadCount: 2,
    isOnline: true,
    avatarColor: '#2563EB',
    initials: 'MV',
    messages: [
      { id: 'm1', text: 'Hi Marcus, my car has been making a grinding noise when braking.', fromMe: true, time: '09:00' },
      { id: 'm2', text: 'That sounds like it could be worn brake pads. Can you bring it in today?', fromMe: false, time: '09:05' },
      { id: 'm3', text: "I'm free after 3 PM. Would that work?", fromMe: true, time: '09:10' },
      { id: 'm4', text: 'Sure, I can start tomorrow morning.', fromMe: false, time: '09:12' },
    ],
  },
  {
    id: 'c2',
    providerId: 'p-home-1',
    name: 'Sarah Jenkins',
    specialization: 'Home Repair',
    lastMessage: 'Got it, I will bring the tools.',
    timestamp: '1d ago',
    unread: false,
    unreadCount: 0,
    isOnline: false,
    avatarColor: '#7C3AED',
    initials: 'SJ',
    messages: [
      { id: 'm1', text: 'Sarah, the ceiling fan in my living room stopped working.', fromMe: true, time: '14:00' },
      { id: 'm2', text: 'Could be a wiring issue or the motor. What model is it?', fromMe: false, time: '14:10' },
      { id: 'm3', text: "It's a Hunter 52-inch, about 5 years old.", fromMe: true, time: '14:15' },
      { id: 'm4', text: 'Got it, I will bring the tools.', fromMe: false, time: '14:20' },
    ],
  },
  {
    id: 'c3',
    providerId: 'p-app-1',
    name: 'Elena Rostova',
    specialization: 'Appliance Technician',
    lastMessage: 'Do you need any parts ordered?',
    timestamp: '3d ago',
    unread: false,
    unreadCount: 0,
    isOnline: true,
    avatarColor: '#D97706',
    initials: 'ER',
    messages: [
      { id: 'm1', text: 'Elena, my refrigerator is not cooling properly.', fromMe: true, time: '10:30' },
      { id: 'm2', text: 'Have you checked if the condenser coils are dirty?', fromMe: false, time: '10:40' },
      { id: 'm3', text: 'I had a look but I am not sure what to check.', fromMe: true, time: '10:45' },
      { id: 'm4', text: 'Do you need any parts ordered?', fromMe: false, time: '10:50' },
    ],
  },
  {
    id: 'c4',
    providerId: 'p-comp-1',
    name: 'Derek Chan',
    specialization: 'Computer Technician',
    lastMessage: 'Your laptop should be ready by Friday.',
    timestamp: '5d ago',
    unread: false,
    unreadCount: 0,
    isOnline: false,
    avatarColor: '#059669',
    initials: 'DC',
    messages: [
      { id: 'm1', text: 'Hi Derek, my laptop is running very slow and overheating.', fromMe: true, time: '11:00' },
      { id: 'm2', text: 'Sounds like it needs a thermal paste replacement and cleanup. I can take a look.', fromMe: false, time: '11:15' },
      { id: 'm3', text: 'Great! When can I drop it off?', fromMe: true, time: '11:20' },
      { id: 'm4', text: 'Your laptop should be ready by Friday.', fromMe: false, time: '11:25' },
    ],
  },
];
