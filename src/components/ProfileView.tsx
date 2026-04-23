import React, { useState, useEffect } from 'react';
import { useAuth } from '../lib/AuthContext';
import { supabase } from '../lib/supabase';
import { User, Save, MapPin, Briefcase, Link as LinkIcon, Edit2, X, Users as UsersIcon, CheckCircle } from 'lucide-react';
import { isValidFileSize, isValidFileType, sanitizeUrl, escapeHtml } from '../lib/sanitize';

export default function ProfileView() {
  const { session, profile: authProfile, refreshProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    title: '',
    organization: '',
    bio: '',
    location_name: '',
    cohort: '',
    linkedin: '',
    type_of_work: '',
    region: '',
    avatar_url: '',
    public_fields: ['name', 'title', 'organization', 'location_name'] as string[],
    cohort_fields: ['name', 'title', 'organization', 'bio', 'location_name', 'linkedin', 'type_of_work'] as string[]
  });

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [activeInvite, setActiveInvite] = useState<any>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    async function checkInvites() {
      if (!session?.user?.email) return;

      // Only search for invites if they are brand new / not onboarded yet
      if (!authProfile || authProfile.is_onboarded === false) {
        const { data } = await supabase
          .from('invitations')
          .select('*')
          .eq('email', session.user.email)
          .eq('status', 'pending')
          .single();

        if (data) {
          setActiveInvite(data);
          
          setFormData(prev => ({
            ...prev,
            name: prev.name || `${data.first_name} ${data.last_name}`.trim(),
            title: prev.title || data.title || '',
            organization: prev.organization || data.organization || '',
            cohort: prev.cohort || data.cohort || '',
            type_of_work: prev.type_of_work || ''
          }));
        }
      }
    }

    checkInvites();
  }, [session, authProfile]);

  useEffect(() => {
    if (authProfile) {
      setFormData({
        name: authProfile.name || session?.user?.user_metadata?.full_name || '',
        title: authProfile.title || '',
        organization: authProfile.organization || '',
        bio: authProfile.bio || '',
        location_name: authProfile.location_name || '',
        cohort: authProfile.cohort || '',
        linkedin: authProfile.linkedin || '',
        type_of_work: authProfile.type_of_work || '',
        region: authProfile.region || '',
        avatar_url: authProfile.avatar_url || session?.user?.user_metadata?.avatar_url || '',
        public_fields: authProfile.public_fields || ['name', 'title', 'organization', 'location_name'],
        cohort_fields: authProfile.cohort_fields || ['name', 'title', 'organization', 'bio', 'location_name', 'linkedin', 'type_of_work']
      });

      // Force edit mode if not onboarded
      if (authProfile.is_onboarded === false) {
        setIsEditing(true);
      }
    } else if (session) {
      setFormData(prev => ({
        ...prev,
        name: session.user?.user_metadata?.full_name || '',
        avatar_url: session.user?.user_metadata?.avatar_url || ''
      }));
      setIsEditing(true); // Force onboarding setup for complete new users
    }
  }, [authProfile, session]);

  if (!session) {
    return (
      <div className="flex-1 p-8 bg-gray-50 h-full flex flex-col items-center justify-center text-center">
        <div className="w-20 h-20 bg-aiedu-aqua text-aiedu-navy border-2 border-aiedu-navy shadow-[4px_4px_0px_#222244] flex items-center justify-center mb-6 skew-x-[-5deg]">
          <User className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-bold text-aiedu-navy mb-4">Sign in Required</h2>
        <p className="text-aiedu-navy/70 max-w-md text-lg">Please sign in to view and edit your educator profile.</p>
      </div>
    );
  }

  const handleSave = async () => {
    setIsLoading(true);
    setSaveError(null);
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: session.user.id,
          email: session.user.email!,
          name: formData.name,
          title: formData.title,
          organization: formData.organization,
          bio: formData.bio,
          location_name: formData.location_name,
          cohort: formData.cohort,
          linkedin: formData.linkedin,
          type_of_work: formData.type_of_work,
          region: formData.region,
          avatar_url: formData.avatar_url,
          public_fields: formData.public_fields,
          cohort_fields: formData.cohort_fields,
          is_onboarded: true,
          updated_at: new Date().toISOString(),
        });
        
      if (error) throw error;

      if (activeInvite) {
        await supabase.from('invitations')
          .update({ status: 'accepted' })
          .eq('id', activeInvite.id);
      }

      await refreshProfile();
      setIsEditing(false);
    } catch (error: any) {
      console.error("Error saving profile", error);
      setSaveError(error.message || "Failed to save profile.");
    } finally {
      setIsLoading(false);
    }
  };

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setIsUploadingAvatar(true);
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${session.user.id}-${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      
      setFormData(prev => ({ ...prev, avatar_url: data.publicUrl }));
    } catch (error) {
      console.error('Error uploading avatar:', error);
      alert('Error uploading avatar. Please make sure you have an "avatars" storage bucket created in Supabase.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const togglePrivacyField = (field: string, target: 'public_fields' | 'cohort_fields') => {
    setFormData(prev => {
      const array = prev[target];
      if (array.includes(field)) {
        return { ...prev, [target]: array.filter(f => f !== field) };
      } else {
        return { ...prev, [target]: [...array, field] };
      }
    });
  };

  const PRIVACY_FIELDS = [
    { id: 'name', label: 'Full Name' },
    { id: 'title', label: 'Professional Title' },
    { id: 'organization', label: 'Organization / School' },
    { id: 'bio', label: 'Bio' },
    { id: 'location_name', label: 'Location' },
    { id: 'linkedin', label: 'LinkedIn URL' },
    { id: 'type_of_work', label: 'Type of Work' },
  ];

  const inputClasses = "w-full px-4 py-2 border-2 border-aiedu-navy rounded-none text-aiedu-navy bg-white focus:outline-none focus:ring-0 focus:shadow-[4px_4px_0px_#00D9D3] transition-all";
  const labelClasses = "block text-sm font-bold text-aiedu-navy mb-2 uppercase tracking-wide";

  // Calculate completion percentage
  const fieldsToCheck = ['name', 'title', 'organization', 'bio', 'location_name', 'cohort', 'linkedin', 'type_of_work', 'avatar_url'];
  const filledFieldsCount = fieldsToCheck.filter(field => formData[field as keyof typeof formData]).length;
  const completionPercentage = Math.round((filledFieldsCount / fieldsToCheck.length) * 100);

  return (
    <div className="flex-1 p-8 bg-gray-50 h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        {(!authProfile?.is_onboarded && session) && (
          <div className="bg-aiedu-aqua p-6 border-2 border-aiedu-navy shadow-[4px_4px_0_#222244] mb-8">
            <h2 className="text-2xl font-bold text-aiedu-navy mb-2 flex items-center gap-2">
              <CheckCircle className="w-6 h-6" /> {activeInvite ? 'You have been invited!' : 'Welcome to the aiEDU Map!'}
            </h2>
            <p className="text-aiedu-navy/80 font-bold">
              {activeInvite 
                ? "An admin has invited you to join the network. We've prefilled some of your information below. Please complete your profile and set your privacy preferences to accept the invitation and become visible on the map!"
                : "Please complete your profile details and set your privacy preferences below. Once you save your changes, your profile will be officially active and visible to others!"}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between border-b-2 border-aiedu-navy pb-4 mb-8">
          <h1 className="text-3xl font-bold text-aiedu-navy">{!authProfile?.is_onboarded ? 'Complete Setup' : 'My Profile'}</h1>
          {!isEditing ? (
            <button 
              onClick={() => setIsEditing(true)}
              className="bg-aiedu-aqua border-2 border-aiedu-navy text-aiedu-navy font-bold flex items-center justify-center gap-2 py-2 px-4 shadow-[4px_4px_0_#222244] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#222244] transition-all uppercase tracking-wide text-sm"
            >
              <Edit2 className="w-4 h-4" /> Edit Profile
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex gap-4">
                <button 
                  onClick={() => setIsEditing(false)}
                  className="bg-white border-2 border-aiedu-navy text-aiedu-navy font-bold flex items-center justify-center gap-2 py-2 px-4 shadow-[4px_4px_0_#EAEAEA] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#EAEAEA] transition-all uppercase tracking-wide text-sm"
                >
                  <X className="w-4 h-4" /> Cancel
                </button>
                <button 
                  onClick={handleSave}
                  disabled={isLoading}
                  className="bg-aiedu-mandarin border-2 border-aiedu-navy text-white font-bold flex items-center justify-center gap-2 py-2 px-4 shadow-[4px_4px_0_#222244] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#222244] transition-all uppercase tracking-wide text-sm disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" /> {isLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
              {saveError && (
                <div className="text-red-500 font-bold text-xs mt-1 bg-red-50 p-2 border-2 border-red-500 text-right">
                  {saveError}
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className="bg-white p-8 border-2 border-aiedu-navy shadow-[4px_4px_0px_#EAEAEA] rounded-none flex flex-col gap-8">
          {isEditing && (
            <div className="w-full bg-aiedu-light-grey border-2 border-aiedu-navy p-4 flex flex-col gap-2">
              <div className="flex justify-between items-center text-sm font-bold text-aiedu-navy uppercase tracking-wide">
                <span>Profile Completeness</span>
                <span>{completionPercentage}%</span>
              </div>
              <div className="w-full h-4 bg-white border-2 border-aiedu-navy overflow-hidden">
                <div 
                  className="h-full bg-aiedu-aqua transition-all duration-500 ease-out" 
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
              {completionPercentage < 100 && (
                <p className="text-xs text-aiedu-navy/70 font-bold mt-1">
                  Fill out more fields to stand out in the network!
                </p>
              )}
            </div>
          )}
          
          <div className="flex flex-col md:flex-row gap-8">
            {/* Avatar Area */}
            <div className="flex flex-col items-center shrink-0">
             <div className="relative w-32 h-32 bg-aiedu-light-grey border-2 border-aiedu-navy shadow-[4px_4px_0px_#00D9D3] flex items-center justify-center overflow-hidden rounded-none mb-4 group">
               {formData.avatar_url ? (
                  <img src={formData.avatar_url} alt="Profile" className="w-full h-full object-cover" />
               ) : (
                  <User className="w-12 h-12 text-aiedu-navy/40" />
               )}
               
               {isEditing && (
                 <label className="absolute inset-0 bg-aiedu-navy/60 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                   {isUploadingAvatar ? (
                     <span className="text-xs font-bold uppercase tracking-wider">Uploading...</span>
                   ) : (
                     <>
                       <Edit2 className="w-6 h-6 mb-1" />
                       <span className="text-xs font-bold uppercase tracking-wider">Change</span>
                     </>
                   )}
                   <input 
                     type="file" 
                     accept="image/*" 
                     className="hidden" 
                     onChange={uploadAvatar} 
                     disabled={isUploadingAvatar}
                   />
                 </label>
               )}
             </div>
             {isEditing ? (
               <p className="text-xs text-aiedu-navy/50 font-bold uppercase tracking-wide">Click photo to update</p>
             ) : (
               <p className="text-xs text-aiedu-navy/50 font-bold uppercase tracking-wide">Profile Photo</p>
             )}
          </div>

          {/* Details Area */}
          <div className="flex-1 space-y-6">
            {!isEditing ? (
              <div className="space-y-6">
                <div>
                  <h2 className="text-3xl font-bold text-aiedu-navy">{escapeHtml(formData.name) || 'Anonymous User'}</h2>
                  <p className="text-lg text-aiedu-mandarin font-bold">
                    {escapeHtml(formData.title || 'No title set')} 
                    {formData.organization && <span className="text-aiedu-navy/70 ml-2">@ {escapeHtml(formData.organization)}</span>}
                  </p>
                </div>
                
                <div className="prose prose-sm font-sans text-aiedu-navy/80">
                  <p>{escapeHtml(formData.bio || 'Add a bio to tell other educators about yourself.')}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t-2 border-aiedu-light-grey">
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-aiedu-aqua" />
                    <span className="font-medium text-aiedu-navy">{escapeHtml(formData.location_name || 'Location not specified')}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Briefcase className="w-5 h-5 text-aiedu-aqua" />
                    <span className="font-medium text-aiedu-navy">{escapeHtml(formData.type_of_work || 'Work type not specified')}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <UsersIcon className="w-5 h-5 text-aiedu-aqua" />
                    <span className="font-medium text-aiedu-navy">{escapeHtml(formData.cohort || 'No cohort')}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <LinkIcon className="w-5 h-5 text-aiedu-aqua" />
                    {formData.linkedin && sanitizeUrl(formData.linkedin) ? (
                      <a href={sanitizeUrl(formData.linkedin)} target="_blank" rel="noopener noreferrer" className="font-medium text-aiedu-blue hover:underline">
                        LinkedIn Profile
                      </a>
                    ) : (
                      <span className="font-medium text-aiedu-navy/50">No social links</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="md:col-span-2">
                    <label className={labelClasses}>Full Name</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} className={inputClasses} placeholder="Your clear name" />
                  </div>
                  <div>
                    <label className={labelClasses}>Professional Title</label>
                    <input type="text" name="title" value={formData.title} onChange={handleChange} className={inputClasses} placeholder="e.g. High School CS Teacher" />
                  </div>
                  <div>
                    <label className={labelClasses}>Organization / School</label>
                    <input type="text" name="organization" value={formData.organization} onChange={handleChange} className={inputClasses} placeholder="e.g. Columbus City Schools" />
                  </div>
                  <div>
                    <label className={labelClasses}>Location</label>
                    <input type="text" name="location_name" value={formData.location_name} onChange={handleChange} className={inputClasses} placeholder="e.g. Columbus, OH" />
                  </div>
                </div>
                
                <div>
                  <label className={labelClasses}>Bio</label>
                  <textarea name="bio" rows={4} value={formData.bio} onChange={handleChange} className={inputClasses} placeholder="Tell the network about your journey and interests..." />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className={labelClasses}>Type of Work</label>
                    <input type="text" name="type_of_work" value={formData.type_of_work} onChange={handleChange} className={inputClasses} placeholder="e.g. Administration, K-12" />
                  </div>
                  <div>
                    <label className={labelClasses}>Cohort / Program <span className="text-xs text-aiedu-mandarin ml-2 norm-case">(Admin Managed)</span></label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        name="cohort" 
                        value={formData.cohort} 
                        readOnly 
                        className={`${inputClasses} bg-gray-100 cursor-not-allowed flex-1`} 
                        placeholder="No cohort assigned" 
                        title="Cohorts are managed by administrators"
                      />
                      <button 
                        type="button"
                        onClick={() => {
                          const additionalCohort = window.prompt("What additional cohort would you like to request to join?");
                          if (additionalCohort) {
                            supabase.from('cohort_requests').insert({
                              user_id: session.user.id,
                              requested_cohort: additionalCohort,
                              status: 'pending'
                            }).then(({ error }) => {
                              if (error) alert("Failed to submit request: " + error.message);
                              else alert("Request submitted successfully to administrators.");
                            });
                          }
                        }}
                        className="bg-aiedu-navy text-white px-4 py-2 font-bold text-xs uppercase tracking-wider whitespace-nowrap hover:bg-aiedu-aqua hover:text-aiedu-navy border-2 border-aiedu-navy transition-colors"
                      >
                        Request Add
                      </button>
                    </div>
                  </div>
                  <div className="md:col-span-2 border-t-2 border-aiedu-light-grey pt-5 mt-2">
                    <label className={labelClasses}>LinkedIn URL</label>
                    <input 
                      type="url" 
                      name="linkedin" 
                      value={formData.linkedin} 
                      onChange={handleChange} 
                      className={inputClasses} 
                      placeholder="https://linkedin.com/in/username"
                      onBlur={(e) => {
                        // SECURITY: Validate URL on blur
                        if (e.target.value && !sanitizeUrl(e.target.value)) {
                          setSaveError('Invalid LinkedIn URL. Please use https://linkedin.com/...');
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="md:col-span-2 border-t-2 border-aiedu-light-grey pt-8 mt-8">
                  <h3 className="text-xl font-bold text-aiedu-navy mb-2">Privacy & Visibility Settings</h3>
                  <p className="text-sm text-aiedu-navy/70 mb-6 font-bold">Select what information is visible to the public, and what information is visible to educators in your cohort.</p>
                  
                  <div className="overflow-x-auto border-2 border-aiedu-navy shadow-[4px_4px_0_#EAEAEA]">
                    <table className="min-w-full divide-y divide-aiedu-navy text-sm font-sans">
                      <thead className="bg-aiedu-light-grey text-aiedu-navy">
                        <tr>
                          <th className="px-4 py-3 text-left font-bold uppercase tracking-wider">Field</th>
                          <th className="px-4 py-3 text-center font-bold uppercase tracking-wider">Public View</th>
                          <th className="px-4 py-3 text-center font-bold uppercase tracking-wider">My Cohort Only</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-aiedu-light-grey">
                        {PRIVACY_FIELDS.map((field) => (
                          <tr key={field.id}>
                            <td className="px-4 py-3 font-bold text-aiedu-navy">{field.label}</td>
                            <td className="px-4 py-3 text-center">
                              <input 
                                type="checkbox" 
                                className="w-5 h-5 rounded-none border-2 border-aiedu-navy text-aiedu-aqua focus:ring-0 checked:bg-aiedu-aqua cursor-pointer transition-colors"
                                checked={formData.public_fields.includes(field.id)}
                                onChange={() => togglePrivacyField(field.id, 'public_fields')}
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              <input 
                                type="checkbox" 
                                className="w-5 h-5 rounded-none border-2 border-aiedu-navy text-aiedu-mandarin focus:ring-0 checked:bg-aiedu-mandarin cursor-pointer transition-colors"
                                checked={formData.cohort_fields.includes(field.id)}
                                onChange={() => togglePrivacyField(field.id, 'cohort_fields')}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  </div>
  );
}
