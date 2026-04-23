import React, { useState, useMemo, useEffect } from 'react';
import { Menu, Share2, Info, Check } from 'lucide-react';
import { Routes, Route, useSearchParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { supabase } from './lib/supabase';
import NetworkingMap from './components/NetworkingMap';
import FilterSidebar from './components/FilterSidebar';
import NavigationSidebar from './components/NavigationSidebar';
import ProfileView from './components/ProfileView';
import AdminView from './components/AdminView';
import MessagesView from './components/MessagesView';
import { MOCK_PROFILES } from './lib/mockData';
import { Database } from './types/supabase';

type Profile = Database['public']['Tables']['profiles']['Row'];

function MapView() {
  const { session, isAdmin, profile: myProfile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [liveProfiles, setLiveProfiles] = useState<Profile[]>([]);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Parse filters from URL on init
  const [filters, setFilters] = useState({
    searchQuery: searchParams.get('search') || '',
    cohorts: searchParams.getAll('cohort'),
    regions: searchParams.getAll('region'),
    accountOwners: searchParams.getAll('owner'),
    typesOfWork: searchParams.getAll('work')
  });

  // Sync state to URL 
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.searchQuery) params.set('search', filters.searchQuery);
    filters.cohorts.forEach(c => params.append('cohort', c));
    filters.regions.forEach(r => params.append('region', r));
    filters.accountOwners.forEach(o => params.append('owner', o));
    filters.typesOfWork.forEach(w => params.append('work', w));
    
    setSearchParams(params, { replace: true });
  }, [filters, setSearchParams]);

  useEffect(() => {
    async function getProfiles() {
      try {
        const { data, error } = await supabase.from('profiles').select('*');
        if (error) throw error;
        if (data) setLiveProfiles(data);
      } catch (error) {
        console.error('Failed to fetch profiles:', error);
        // TODO: Display error UI to user instead of silent failure
      }
    }
    getProfiles();
  }, []);

  const allProfiles = useMemo(() => {
    // Combine real live profiles with mock background profiles
    // Ensure no ID collisions
    const liveIds = new Set(liveProfiles.map(p => p.id));
    const mocks = MOCK_PROFILES.filter(mp => !liveIds.has(mp.id));
    return [...liveProfiles, ...mocks] as Profile[];
  }, [liveProfiles]);

  const filteredProfiles = useMemo(() => {
    return allProfiles.filter(profile => {
      // Search
      const searchLower = filters.searchQuery.toLowerCase();
      const matchesSearch = !filters.searchQuery || 
        profile.name?.toLowerCase().includes(searchLower) ||
        (profile.title && profile.title.toLowerCase().includes(searchLower)) ||
        (profile.bio && profile.bio.toLowerCase().includes(searchLower));

      const profileCohorts = profile.cohort ? profile.cohort.split(',').map(c => c.trim()).filter(Boolean) : [];
      const matchesCohort = filters.cohorts.length === 0 || 
        profileCohorts.some(c => filters.cohorts.includes(c));

      const matchesRegion = filters.regions.length === 0 || 
        (profile.region && filters.regions.includes(profile.region));

      const matchesWork = filters.typesOfWork.length === 0 || 
        (profile.type_of_work && filters.typesOfWork.includes(profile.type_of_work));

      const matchesOwner = filters.accountOwners.length === 0 || 
        (profile.account_owner && filters.accountOwners.includes(profile.account_owner));

      // ONLY SHOW PROFILES THAT HAVE BEEN OFFICIALLY ONBOARDED
      const isOnboarded = profile.is_onboarded === true || profile.id.startsWith('mock-');

      return isOnboarded && matchesSearch && matchesCohort && matchesRegion && matchesWork && matchesOwner;
    }).map(profile => {
      // Apply Privacy Bounds (Admin sees everything securely)
      const isSelf = session?.user?.id === profile.id;
      
      const myCohorts = myProfile?.cohort ? myProfile.cohort.split(',').map(c => c.trim()).filter(Boolean) : [];
      const theirCohorts = profile.cohort ? profile.cohort.split(',').map(c => c.trim()).filter(Boolean) : [];
      const isSameCohort = myCohorts.some(c => theirCohorts.includes(c));
      
      if (isAdmin || isSelf) return profile;

      // Extract allowed fields
      const publicFields = profile.public_fields || ['name', 'title', 'location_name', 'organization'];
      const cohortFields = profile.cohort_fields || ['name', 'title', 'organization', 'bio', 'location_name', 'linkedin', 'type_of_work'];
      
      const allowedFields = isSameCohort ? [...publicFields, ...cohortFields] : publicFields;

      // Strip disallowed fields
      const securedProfile = { ...profile };
      ['name', 'title', 'organization', 'bio', 'location_name', 'linkedin', 'type_of_work', 'account_owner', 'region'].forEach((field) => {
        if (!allowedFields.includes(field)) {
          // @ts-ignore
          securedProfile[field] = null;
        }
      });

      return securedProfile;
    });
  }, [allProfiles, filters, session, isAdmin, myProfile]);

  const copyShareLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-gray-50 overflow-hidden">
      <header className="bg-white border-b border-aiedu-light-grey z-10 shrink-0">
        <div className="px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsMobileFiltersOpen(true)}
              className="md:hidden p-2 text-aiedu-navy hover:bg-aiedu-light-grey rounded-none"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-aiedu-navy tracking-tight">Global Map</h2>
            {isAdmin && <span className="bg-aiedu-light-grey text-aiedu-navy text-xs font-bold px-2 py-1 ml-2 uppercase">Admin View</span>}
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={copyShareLink}
              className="hidden md:flex items-center gap-2 text-sm font-bold text-aiedu-navy bg-aiedu-aqua border-2 border-aiedu-navy px-4 py-2 rounded-none shadow-[4px_4px_0px_#222244] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#222244] transition-all"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              {copiedLink ? 'Link Copied!' : 'Share View'}
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <FilterSidebar 
          filters={filters} 
          setFilters={setFilters} 
          availableProfiles={allProfiles}
          isMobileOpen={isMobileFiltersOpen}
          setIsMobileOpen={setIsMobileFiltersOpen}
        />
        
        <main className="flex-1 relative flex flex-col">
          <div className="flex-1 relative z-0">
            <NetworkingMap profiles={filteredProfiles} />
          </div>
          
          <div className="bg-white border-t border-gray-200 px-4 py-2 shrink-0 flex justify-between items-center text-sm text-gray-600">
            <div>
              Showing {filteredProfiles.length} of {allProfiles.length} educators
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function MainLayout() {
  return (
    <div className="flex h-screen w-full overflow-hidden font-sans text-aiedu-navy">
      <NavigationSidebar />
      <Routes>
        <Route path="/" element={<MapView />} />
        <Route path="/profile" element={<ProfileView />} />
        <Route path="/admin" element={<AdminView />} />
        <Route path="/messages" element={<MessagesView />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
