import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Database } from '../types/supabase';
import { Mail, MapPin, Briefcase } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { escapeHtml, isValidLat, isValidLng } from '../lib/sanitize';

// Fix for default Leaflet marker icon issues in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

type Profile = Database['public']['Tables']['profiles']['Row'];

interface NetworkingMapProps {
  profiles: Profile[];
}

function MapUpdater({ profiles }: { profiles: Profile[] }) {
  const map = useMap();
  useEffect(() => {
    if (profiles.length === 0) return;
    
    const bounds = L.latLngBounds(profiles.filter(p => p.lat && p.lng).map(p => [p.lat!, p.lng!]));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [profiles, map]);
  return null;
}

export default function NetworkingMap({ profiles }: NetworkingMapProps) {
  // SECURITY: Validate coordinate ranges to prevent map crashes
  const validProfiles = profiles.filter(p => isValidLat(p.lat) && isValidLng(p.lng));
  const navigate = useNavigate();

  return (
    <div className="h-full w-full relative z-0">
      <MapContainer 
        center={[39.8283, -98.5795]} // Center of US
        zoom={4} 
        className="h-full w-full"
        zoomControl={false} // Add custom position if needed
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapUpdater profiles={validProfiles} />
        
        {validProfiles.map(profile => (
          <Marker 
            key={profile.id} 
            position={[profile.lat!, profile.lng!]}
          >
            <Popup className="custom-popup rounded-none max-w-sm">
              <div className="p-3 w-[260px] font-sans">
                <div className="flex items-start gap-4 mb-4 border-b-2 border-aiedu-light-grey pb-4">
                  {profile.avatar_url ? (
                    <img src={profile.avatar_url} alt={profile.name} className="w-14 h-14 rounded-none border-2 border-aiedu-navy object-cover shadow-[2px_2px_0px_#00D9D3]" />
                  ) : (
                    <div className="w-14 h-14 rounded-none bg-aiedu-aqua border-2 border-aiedu-navy shadow-[2px_2px_0px_#222244] flex items-center justify-center text-aiedu-navy font-bold text-xl">
                      {profile.name.charAt(0)}
                    </div>
                  )}
                  <div className="flex-1 mt-1">
                    <h3 className="font-bold text-aiedu-navy leading-tight text-lg">{escapeHtml(profile.name)}</h3>
                    <p className="text-xs font-bold text-aiedu-navy/60 mt-1 uppercase tracking-wide">{escapeHtml(profile.title)}</p>
                  </div>
                </div>
                
                <div className="space-y-3 text-sm text-aiedu-navy">
                  {profile.location_name && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-aiedu-mandarin" />
                      <span className="font-medium">{escapeHtml(profile.location_name)}</span>
                    </div>
                  )}
                  {profile.type_of_work && (
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-aiedu-mandarin" />
                      <span className="font-medium">{escapeHtml(profile.type_of_work)}</span>
                    </div>
                  )}
                </div>
                
                {profile.cohort && (
                  <div className="mt-4 pt-1">
                    <span className="inline-block px-3 py-1 bg-aiedu-light-grey border-2 border-aiedu-navy text-aiedu-navy text-xs font-bold uppercase tracking-wider">
                      {escapeHtml(profile.cohort)}
                    </span>
                  </div>
                )}
                
                <div className="mt-5 flex justify-between">
                  <button 
                    onClick={() => navigate(`/messages?userId=${profile.id}`)}
                    className="w-full bg-aiedu-aqua border-2 border-aiedu-navy text-aiedu-navy font-bold flex items-center justify-center gap-2 py-2 px-4 shadow-[4px_4px_0_#222244] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#222244] transition-all"
                  >
                    <Mail className="w-4 h-4" /> Message
                  </button>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
