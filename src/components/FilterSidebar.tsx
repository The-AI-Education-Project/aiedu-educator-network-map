import React from 'react';
import { Database } from '../types/supabase';
import { Search, Filter, X } from 'lucide-react';

type Profile = Database['public']['Tables']['profiles']['Row'];

interface FilterState {
  searchQuery: string;
  cohorts: string[];
  regions: string[];
  accountOwners: string[];
  typesOfWork: string[];
}

interface FilterSidebarProps {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  availableProfiles: Profile[];
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export default function FilterSidebar({ filters, setFilters, availableProfiles, isMobileOpen, setIsMobileOpen }: FilterSidebarProps) {
  // Extract unique values for filter options
  const uniqueCohorts = Array.from(new Set(
    availableProfiles.flatMap(p => p.cohort ? p.cohort.split(',').map(c => c.trim()) : [])
  )).filter(Boolean).sort() as string[];
  
  const uniqueRegions = Array.from(new Set(availableProfiles.map(p => p.region).filter(Boolean))).sort() as string[];
  const uniqueAccountOwners = Array.from(new Set(availableProfiles.map(p => p.account_owner).filter(Boolean))).sort() as string[];
  const uniqueTypesOfWork = Array.from(new Set(availableProfiles.map(p => p.type_of_work).filter(Boolean))).sort() as string[];

  const handleCheckboxChange = (category: keyof FilterState, value: string) => {
    setFilters(prev => {
      const currentSelection = prev[category] as string[];
      if (currentSelection.includes(value)) {
        return { ...prev, [category]: currentSelection.filter(item => item !== value) };
      } else {
        return { ...prev, [category]: [...currentSelection, value] };
      }
    });
  };

  const clearFilters = () => {
    setFilters({
      searchQuery: '',
      cohorts: [],
      regions: [],
      accountOwners: [],
      typesOfWork: []
    });
  };

  const activeFilterCount = filters.cohorts.length + filters.regions.length + filters.accountOwners.length + filters.typesOfWork.length;

  return (
    <div className={`fixed inset-y-0 left-0 z-40 w-80 transform bg-white border-r-2 border-aiedu-navy shadow-[4px_0_0_#EAEAEA] transition-transform duration-300 ease-in-out flex flex-col md:relative md:translate-x-0 md:shadow-none ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between p-4 border-b-2 border-aiedu-navy bg-aiedu-light-grey">
        <h2 className="text-lg font-bold text-aiedu-navy flex items-center gap-2">
          <Filter className="w-5 h-5 text-aiedu-mandarin" />
          Map Filters
        </h2>
        <button onClick={() => setIsMobileOpen(false)} className="md:hidden text-aiedu-navy hover:text-aiedu-mandarin">
          <X className="w-5 h-5 border-2 border-transparent hover:border-aiedu-navy bg-transparent transition-all" />
        </button>
      </div>

      <div className="p-4 overflow-y-auto flex-1 space-y-8">
        {/* Search */}
        <div>
          <label htmlFor="search" className="block text-sm font-bold text-aiedu-navy mb-2 uppercase tracking-wide">Search</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-aiedu-navy/50" />
            </div>
            <input
              type="text"
              id="search"
              className="block w-full pl-10 pr-3 py-2 border-2 border-aiedu-navy rounded-none text-aiedu-navy bg-white placeholder-aiedu-navy/40 focus:outline-none focus:ring-0 focus:shadow-[4px_4px_0px_#00D9D3] transition-all sm:text-sm"
              placeholder="Search name, role..."
              value={filters.searchQuery}
              onChange={(e) => setFilters(prev => ({ ...prev, searchQuery: e.target.value }))}
            />
          </div>
        </div>

        {/* Cohort Filter */}
        {uniqueCohorts.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-aiedu-navy mb-3 border-b-2 border-aiedu-light-grey pb-1 uppercase tracking-wide">Cohort</h3>
            <div className="space-y-3">
              {uniqueCohorts.map(cohort => (
                <label key={cohort} className="flex items-center cursor-pointer group">
                  <div className="relative flex items-center justify-center">
                     <input
                      type="checkbox"
                      className="peer h-5 w-5 appearance-none border-2 border-aiedu-navy rounded-none checked:bg-aiedu-aqua checked:border-aiedu-navy cursor-pointer transition-all"
                      checked={filters.cohorts.includes(cohort)}
                      onChange={() => handleCheckboxChange('cohorts', cohort)}
                     />
                     <svg className="absolute w-3 h-3 text-aiedu-navy opacity-0 peer-checked:opacity-100 pointer-events-none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="4" stroke="currentColor">
                       <path strokeLinecap="square" strokeLinejoin="miter" d="M4.5 12.75l6 6 9-13.5" />
                     </svg>
                  </div>
                  <span className="ml-3 text-sm font-medium text-aiedu-navy group-hover:text-aiedu-mandarin transition-colors">{cohort}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Region Filter */}
        {uniqueRegions.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-aiedu-navy mb-3 border-b-2 border-aiedu-light-grey pb-1 uppercase tracking-wide">Region</h3>
            <div className="space-y-3">
              {uniqueRegions.map(region => (
                <label key={region} className="flex items-center cursor-pointer group">
                  <div className="relative flex items-center justify-center">
                     <input
                      type="checkbox"
                      className="peer h-5 w-5 appearance-none border-2 border-aiedu-navy rounded-none checked:bg-aiedu-mandarin checked:border-aiedu-navy cursor-pointer transition-all"
                      checked={filters.regions.includes(region)}
                      onChange={() => handleCheckboxChange('regions', region)}
                     />
                     <svg className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 pointer-events-none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="4" stroke="currentColor">
                       <path strokeLinecap="square" strokeLinejoin="miter" d="M4.5 12.75l6 6 9-13.5" />
                     </svg>
                  </div>
                  <span className="ml-3 text-sm font-medium text-aiedu-navy group-hover:text-aiedu-mandarin transition-colors">{region}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Type of Work Filter */}
        {uniqueTypesOfWork.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-aiedu-navy mb-3 border-b-2 border-aiedu-light-grey pb-1 uppercase tracking-wide">Type of Work</h3>
            <div className="space-y-3">
              {uniqueTypesOfWork.map(type => (
                <label key={type} className="flex items-center cursor-pointer group">
                  <div className="relative flex items-center justify-center">
                     <input
                      type="checkbox"
                      className="peer h-5 w-5 appearance-none border-2 border-aiedu-navy rounded-none checked:bg-aiedu-aqua checked:border-aiedu-navy cursor-pointer transition-all"
                      checked={filters.typesOfWork.includes(type)}
                      onChange={() => handleCheckboxChange('typesOfWork', type)}
                     />
                     <svg className="absolute w-3 h-3 text-aiedu-navy opacity-0 peer-checked:opacity-100 pointer-events-none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="4" stroke="currentColor">
                       <path strokeLinecap="square" strokeLinejoin="miter" d="M4.5 12.75l6 6 9-13.5" />
                     </svg>
                  </div>
                  <span className="ml-3 text-sm font-medium text-aiedu-navy group-hover:text-aiedu-mandarin transition-colors">{type}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Account Owner Filter */}
        {uniqueAccountOwners.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-aiedu-navy mb-3 border-b-2 border-aiedu-light-grey pb-1 uppercase tracking-wide">Account Owner</h3>
            <div className="space-y-3">
              {uniqueAccountOwners.map(owner => (
                <label key={owner} className="flex items-center cursor-pointer group">
                  <div className="relative flex items-center justify-center">
                     <input
                      type="checkbox"
                      className="peer h-5 w-5 appearance-none border-2 border-aiedu-navy rounded-none checked:bg-aiedu-mandarin checked:border-aiedu-navy cursor-pointer transition-all"
                      checked={filters.accountOwners.includes(owner)}
                      onChange={() => handleCheckboxChange('accountOwners', owner)}
                     />
                     <svg className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 pointer-events-none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="4" stroke="currentColor">
                       <path strokeLinecap="square" strokeLinejoin="miter" d="M4.5 12.75l6 6 9-13.5" />
                     </svg>
                  </div>
                  <span className="ml-3 text-sm font-medium text-aiedu-navy group-hover:text-aiedu-mandarin transition-colors">{owner}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {activeFilterCount > 0 && (
        <div className="p-4 border-t-2 border-aiedu-navy bg-white">
          <button
            onClick={clearFilters}
            className="w-full py-2 px-4 border-2 border-aiedu-navy text-sm font-bold text-white bg-aiedu-navy shadow-[4px_4px_0_#00D9D3] rounded-none hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#00D9D3] transition-all uppercase tracking-wide"
          >
            Clear {activeFilterCount} Filters
          </button>
        </div>
      )}
    </div>
  );
}
