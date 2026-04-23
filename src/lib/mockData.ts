import { Database } from '../types/supabase';

type Profile = Database['public']['Tables']['profiles']['Row'];

export const MOCK_PROFILES: Profile[] = [
  {
    id: '1',
    email: 'educator1@example.com',
    name: 'Sarah Jenkins',
    role: 'user',
    avatar_url: 'https://i.pravatar.cc/150?u=1',
    lat: 39.9612, // Columbus, OH area
    lng: -82.9988,
    location_name: 'Columbus, OH',
    cohort: 'Vibecoding Ohio 2026',
    region: 'Midwest',
    account_owner: 'Alex Smith',
    type_of_work: 'High School CS Teacher',
    title: 'Computer Science Educator',
    bio: 'Passionate about bringing AI into the classroom. Part of the aiEDU Vibecoding initiative.',
    linkedin: 'https://linkedin.com/in/placeholder',
    updated_at: new Date().toISOString()
  },
  {
    id: '2',
    email: 'educator2@example.com',
    name: 'Marcus Johnson',
    role: 'user',
    avatar_url: 'https://i.pravatar.cc/150?u=2',
    lat: 41.4993, // Cleveland, OH area
    lng: -81.6944,
    location_name: 'Cleveland, OH',
    cohort: 'Vibecoding Ohio 2026',
    region: 'Midwest',
    account_owner: 'Alex Smith',
    type_of_work: 'Middle School STEM',
    title: 'STEM Coordinator',
    bio: 'Building foundational AI literacy in middle schools.',
    linkedin: null,
    updated_at: new Date().toISOString()
  },
  {
    id: '3',
    email: 'educator3@example.com',
    name: 'Emily Chen',
    role: 'user',
    avatar_url: 'https://i.pravatar.cc/150?u=3',
    lat: 34.0522, // Los Angeles, CA
    lng: -118.2437,
    location_name: 'Los Angeles, CA',
    cohort: 'aiEDU National PLC 2025',
    region: 'West',
    account_owner: 'Jordan Lee',
    type_of_work: 'District Administrator',
    title: 'Director of Technology',
    bio: 'Scaling AI education across the district.',
    linkedin: 'https://linkedin.com/in/placeholder',
    updated_at: new Date().toISOString()
  },
  {
    id: '4',
    email: 'admin@aiedu.org',
    name: 'Kristen',
    role: 'admin',
    avatar_url: 'https://i.pravatar.cc/150?u=4',
    lat: 38.9072, // Washington, DC
    lng: -77.0369,
    location_name: 'Washington, DC',
    cohort: 'Team aiEDU',
    region: 'East',
    account_owner: 'Internal',
    type_of_work: 'Staff',
    title: 'Partnerships Director',
    bio: 'Helping educators connect and learn.',
    linkedin: null,
    updated_at: new Date().toISOString()
  },
  {
    id: '5',
    email: 'educator5@example.com',
    name: 'David Wilson',
    role: 'user',
    avatar_url: 'https://i.pravatar.cc/150?u=5',
    lat: 39.1031, // Cincinnati, OH area
    lng: -84.5120,
    location_name: 'Cincinnati, OH',
    cohort: 'Vibecoding Ohio 2026',
    region: 'Midwest',
    account_owner: 'Alex Smith',
    type_of_work: 'High School CS Teacher',
    title: 'Tech Integration Specialist',
    bio: 'Integrating generative AI creatively in curricula.',
    linkedin: null,
    updated_at: new Date().toISOString()
  }
];
