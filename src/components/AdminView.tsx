import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { supabase } from '../lib/supabase';
import { Upload, Users, CheckCircle, AlertCircle, RefreshCw, Mail, Shield, ShieldOff, Edit2, Check, X, Layers, Plus, Trash2 } from 'lucide-react';
import { Database } from '../types/supabase';
import { isValidEmail, isValidFileSize, isValidFileType } from '../lib/sanitize';

type Profile = Database['public']['Tables']['profiles']['Row'];
type Invitation = Database['public']['Tables']['invitations']['Row'];

interface InviteRecord {
  first_name: string;
  last_name: string;
  email: string;
  organization: string;
  title: string;
  cohort: string;
}

interface CohortRequest {
  id: string;
  user_id: string;
  requested_cohort: string;
  status: string;
  created_at: string;
  profiles: {
    name: string;
    email: string;
    cohort: string;
  };
}

interface MasterCohort {
  id: string;
  name: string;
}

export default function AdminView() {
  const [activeTab, setActiveTab] = useState<'upload' | 'users' | 'invites' | 'requests' | 'cohorts'>('users');
  const [invites, setInvites] = useState<InviteRecord[]>([]); // For CSV upload
  
  const [existingProfiles, setExistingProfiles] = useState<Profile[]>([]);
  const [existingInvites, setExistingInvites] = useState<Invitation[]>([]);
  const [cohortRequests, setCohortRequests] = useState<CohortRequest[]>([]);
  const [masterCohorts, setMasterCohorts] = useState<MasterCohort[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Cohort Management state
  const [newCohortName, setNewCohortName] = useState('');

  // Inline editing state
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editCohortValue, setEditCohortValue] = useState('');

  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState<{type: 'idle' | 'success' | 'error', message: string}>({ type: 'idle', message: '' });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setIsLoadingData(true);
    try {
      // Regardless, fetch master cohorts for multi-selects and assignments if possible
      const { data: cohortsData } = await supabase.from('cohorts').select('*').order('name');
      if (cohortsData) setMasterCohorts(cohortsData);

      if (activeTab === 'users') {
        const { data, error } = await supabase.from('profiles').select('*').order('name');
        if (error) throw error;
        setExistingProfiles(data || []);
      } else if (activeTab === 'invites') {
        const { data, error } = await supabase.from('invitations').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        setExistingInvites(data || []);
      } else if (activeTab === 'requests') {
        // Fetch cohort requests with nested profile data
        const { data, error } = await supabase
          .from('cohort_requests')
          .select(`
            *,
            profiles(name, email, cohort)
          `)
          .order('created_at', { ascending: false });
        if (error) throw error;
        setCohortRequests(data as any || []);
      } else if (activeTab === 'cohorts') {
        // Handled globally at top of function
      }
    } catch (err: any) {
      console.error('Data fetch error:', err);
      setStatus({ type: 'error', message: `Failed to load data: ${err.message}` });
    } finally {
      setIsLoadingData(false);
    }
  };

  const createCohort = async () => {
    if (!newCohortName.trim()) return;
    try {
      const { error } = await supabase.from('cohorts').insert({ name: newCohortName.trim() });
      if (error && error.code !== '42P01') throw error; // Ignore if table isn't created yet; handle normally
      if (error && error.code === '42P01') {
        alert("The generic 'cohorts' table does not exist in your database yet. Please run the SQL schema generation script to enable total cohort management.");
        return;
      }
      setNewCohortName('');
      fetchData();
    } catch (err: any) {
      alert(`Error creating cohort: ${err.message}`);
    }
  };

  const deleteCohort = async (cohortId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete the active segment "${name}"? This removes it from the master list, although it will not modify existing user string tags automatically.`)) return;
    try {
      const { error } = await supabase.from('cohorts').delete().eq('id', cohortId);
      if (error) throw error;
      fetchData();
    } catch (err: any) {
      alert(`Error deleting cohort: ${err.message}`);
    }
  };

  const startEditingCohort = (user: Profile) => {
    setEditingUserId(user.id);
    setEditCohortValue(user.cohort || '');
  };

  const saveCohortEdit = async (userId: string) => {
    try {
      const { error } = await supabase.from('profiles').update({ cohort: editCohortValue }).eq('id', userId);
      if (error) throw error;
      setEditingUserId(null);
      fetchData();
    } catch (err: any) {
      alert(`Error saving cohort: ${err.message}`);
    }
  };

  const handleRequest = async (req: CohortRequest, approved: boolean) => {
    try {
      if (approved) {
        // Append the cohort
        const existingCohorts = req.profiles.cohort ? req.profiles.cohort.split(',').map(c => c.trim()) : [];
        if (!existingCohorts.includes(req.requested_cohort)) {
          existingCohorts.push(req.requested_cohort);
          const newCohortString = existingCohorts.join(', ');
          
          await supabase.from('profiles').update({ cohort: newCohortString }).eq('id', req.user_id);
        }
      }
      
      const { error } = await supabase.from('cohort_requests').update({ status: approved ? 'approved' : 'rejected' }).eq('id', req.id);
      if (error) throw error;
      
      fetchData();
    } catch (err: any) {
      alert(`Error processing request: ${err.message}`);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // SECURITY: Validate file before processing
    if (!isValidFileType(file.name, ['csv'])) {
      setStatus({ type: 'error', message: 'Only CSV files are allowed' });
      return;
    }

    if (!isValidFileSize(file.size, 5)) {
      setStatus({ type: 'error', message: 'File size must be less than 5MB' });
      return;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsed = results.data
          .map((row: any) => ({
            first_name: (row['first_name'] || row['First Name'] || row['firstname'] || '').trim(),
            last_name: (row['last_name'] || row['Last Name'] || row['lastname'] || '').trim(),
            email: (row['email'] || row['Email'] || '').trim(),
            organization: (row['organization'] || row['Organization'] || '').trim(),
            title: (row['title'] || row['Title'] || '').trim(),
            cohort: (row['cohort'] || row['Cohort'] || '').trim()
          }))
          .filter(invite => {
            // SECURITY: Validate email format
            if (!invite.email || !isValidEmail(invite.email)) {
              console.warn(`Skipping invalid email: ${invite.email}`);
              return false;
            }
            return true;
          });
        
        if (parsed.length === 0) {
          setStatus({ type: 'error', message: 'No valid invitations found in CSV' });
          return;
        }

        if (parsed.length < results.data.length) {
          console.warn(`Filtered out ${results.data.length - parsed.length} invalid rows`);
        }
        
        setInvites(parsed);
      },
      error: (error) => {
        setStatus({ type: 'error', message: `Error parsing CSV: ${error.message}` });
      }
    });
  };

  const processInvites = async () => {
    if (invites.length === 0) return;
    setIsUploading(true);
    setStatus({ type: 'idle', message: '' });

    try {
      const { error } = await supabase.from('invitations').insert(
        invites.map(inv => ({ ...inv, status: 'pending' }))
      );

      if (error) throw error;
      
      setStatus({ type: 'success', message: `Successfully processed ${invites.length} invitations.` });
      setInvites([]);
      if (activeTab === 'invites') fetchData();
    } catch (err: any) {
      console.error('Invite Upload Error:', err);
      setStatus({ type: 'error', message: `Failed to import: ${err.message}` });
    } finally {
      setIsUploading(false);
    }
  };

  const toggleAdminRole = async (profileId: string, currentRole: string) => {
    try {
      const newRole = currentRole === 'admin' ? 'user' : 'admin';
      const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', profileId);
      if (error) throw error;
      fetchData();
    } catch (err: any) {
      alert(`Error updating role: ${err.message}`);
    }
  };

  return (
    <div className="flex-1 p-8 bg-gray-50 h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        <div className="flex items-center justify-between border-b-2 border-aiedu-navy pb-4 mb-8">
          <h1 className="text-3xl font-bold text-aiedu-navy">Admin Dashboard</h1>
        </div>
        
        {status.message && (
          <div className={`p-4 mb-6 border-2 border-aiedu-navy flex items-start gap-3 shadow-[4px_4px_0_#222244] ${status.type === 'success' ? 'bg-aiedu-light-grey' : 'bg-red-50 text-red-900'}`}>
            {status.type === 'success' ? <CheckCircle className="w-5 h-5 text-aiedu-navy shrink-0" /> : <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />}
            <div>
              <h3 className="font-bold uppercase tracking-wide text-xs">{status.type === 'success' ? 'Success' : 'Error'}</h3>
              <p className="font-bold">{status.message}</p>
            </div>
          </div>
        )}

        <div className="flex gap-4 border-b-2 border-aiedu-navy/20 pb-4 mb-6 flex-wrap">
          <button 
            onClick={() => setActiveTab('users')} 
            className={`font-bold px-4 py-2 uppercase tracking-wide text-sm transition-all border-2 ${activeTab === 'users' ? 'bg-aiedu-navy text-white flex items-center gap-2 border-aiedu-navy shadow-[4px_4px_0_#00D9D3]' : 'bg-white text-aiedu-navy border-transparent hover:border-aiedu-navy'}`}
          >
            <Users className="w-4 h-4" /> Registered Users
          </button>
          <button 
            onClick={() => setActiveTab('cohorts')} 
            className={`font-bold px-4 py-2 uppercase tracking-wide text-sm transition-all border-2 ${activeTab === 'cohorts' ? 'bg-aiedu-navy text-white flex items-center gap-2 border-aiedu-navy shadow-[4px_4px_0_#00D9D3]' : 'bg-white text-aiedu-navy border-transparent hover:border-aiedu-navy'}`}
          >
            <Layers className="w-4 h-4" /> Manage Cohorts
          </button>
          <button 
            onClick={() => setActiveTab('requests')} 
            className={`font-bold px-4 py-2 uppercase tracking-wide text-sm transition-all border-2 ${activeTab === 'requests' ? 'bg-aiedu-navy text-white flex items-center gap-2 border-aiedu-navy shadow-[4px_4px_0_#00D9D3]' : 'bg-white text-aiedu-navy border-transparent hover:border-aiedu-navy'}`}
          >
            <Shield className="w-4 h-4" /> Cohort Requests
          </button>
          <button 
            onClick={() => setActiveTab('invites')} 
            className={`font-bold px-4 py-2 uppercase tracking-wide text-sm transition-all border-2 ${activeTab === 'invites' ? 'bg-aiedu-navy text-white flex items-center gap-2 border-aiedu-navy shadow-[4px_4px_0_#00D9D3]' : 'bg-white text-aiedu-navy border-transparent hover:border-aiedu-navy'}`}
          >
            <Mail className="w-4 h-4" /> View Invites
          </button>
          <button 
            onClick={() => setActiveTab('upload')} 
            className={`font-bold px-4 py-2 uppercase tracking-wide text-sm transition-all border-2 ${activeTab === 'upload' ? 'bg-aiedu-navy text-white flex items-center gap-2 border-aiedu-navy shadow-[4px_4px_0_#00D9D3]' : 'bg-white text-aiedu-navy border-transparent hover:border-aiedu-navy'}`}
          >
            <Upload className="w-4 h-4" /> Bulk Upload
          </button>
        </div>

        {activeTab === 'users' && (
          <div className="bg-white p-6 border-2 border-aiedu-navy shadow-[4px_4px_0px_#EAEAEA] rounded-none overflow-x-auto">
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-bold text-aiedu-navy flex items-center gap-2">Registered Users</h2>
               <button onClick={fetchData} className="text-aiedu-navy hover:text-aiedu-aqua transition-colors"><RefreshCw className={`w-5 h-5 ${isLoadingData ? 'animate-spin' : ''}`} /></button>
             </div>
             
             <div className="border border-aiedu-navy overflow-hidden min-w-[800px]">
                <table className="min-w-full divide-y divide-aiedu-navy">
                  <thead className="bg-aiedu-navy text-white text-left font-bold uppercase tracking-wider text-xs">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3 w-64">Cohort</th>
                      <th className="px-4 py-3">Onboarded</th>
                      <th className="px-4 py-3">Role</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {existingProfiles.length === 0 && !isLoadingData && (
                      <tr><td colSpan={5} className="px-4 py-6 text-center text-aiedu-navy/50 font-bold">No users registered yet.</td></tr>
                    )}
                    {existingProfiles.map((p) => (
                      <tr key={p.id} className="text-sm font-medium text-aiedu-navy">
                        <td className="px-4 py-2">{p.name || '-'}</td>
                        <td className="px-4 py-2">{p.email}</td>
                        <td className="px-4 py-2 group">
                          {editingUserId === p.id ? (
                            <div className="flex flex-col gap-2 relative">
                              <div className="bg-white border-2 border-aiedu-navy p-3 shadow-[4px_4px_0_#222244] w-64 absolute top-0 left-0 z-50">
                                <h4 className="text-xs font-bold uppercase tracking-wider mb-2 text-aiedu-navy">Assign Cohorts</h4>
                                <div className="max-h-48 overflow-y-auto flex flex-col gap-2 mb-3">
                                  {masterCohorts.length > 0 ? (
                                    masterCohorts.map(c => (
                                      <label key={c.id} className="flex items-center gap-2 cursor-pointer text-sm">
                                        <input 
                                          type="checkbox"
                                          className="w-4 h-4 border-2 border-aiedu-navy text-aiedu-aqua focus:ring-0 rounded-none cursor-pointer"
                                          checked={editCohortValue.split(',').map(s=>s.trim()).includes(c.name)}
                                          onChange={(e) => {
                                            const current = editCohortValue.split(',').map(s=>s.trim()).filter(Boolean);
                                            if (e.target.checked && !current.includes(c.name)) {
                                              setEditCohortValue([...current, c.name].join(', '));
                                            } else {
                                              setEditCohortValue(current.filter(n => n !== c.name).join(', '));
                                            }
                                          }}
                                        />
                                        <span>{c.name}</span>
                                      </label>
                                    ))
                                  ) : (
                                    <span className="text-xs text-gray-500 italic">No master cohorts created yet. Use manual input.</span>
                                  )}
                                </div>
                                <input 
                                  type="text" 
                                  placeholder="Manual override string..."
                                  value={editCohortValue} 
                                  onChange={(e) => setEditCohortValue(e.target.value)}
                                  className="border-2 border-aiedu-navy px-2 py-1 text-xs w-full focus:outline-none focus:ring-0 mb-3 block"
                                />
                                <div className="flex justify-end gap-2">
                                  <button onClick={() => saveCohortEdit(p.id)} className="px-3 py-1 bg-aiedu-aqua border-2 border-aiedu-navy text-xs font-bold uppercase hover:bg-aiedu-navy hover:text-white transition-all">Save</button>
                                  <button onClick={() => setEditingUserId(null)} className="px-3 py-1 bg-white border-2 border-aiedu-navy text-xs font-bold uppercase hover:bg-gray-100 transition-all text-aiedu-navy">Cancel</button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <span className="truncate max-w-[200px]">{p.cohort || <span className="text-gray-400 italic">None</span>}</span>
                              <button onClick={() => startEditingCohort(p)} className="p-1 text-gray-400 opacity-0 group-hover:opacity-100 hover:text-aiedu-aqua transition-all">
                                <Edit2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-2">{p.is_onboarded ? 'Yes' : 'No'}</td>
                        <td className="px-4 py-2">
                          <button 
                            onClick={() => toggleAdminRole(p.id, p.role || 'user')}
                            className={`flex items-center gap-1 px-2 py-1 text-xs border-2 transition-all ${p.role === 'admin' ? 'border-aiedu-mandarin bg-aiedu-mandarin/10 text-aiedu-mandarin hover:bg-aiedu-mandarin hover:text-white' : 'border-aiedu-light-grey text-aiedu-navy/50 hover:border-aiedu-navy hover:text-aiedu-navy'}`}
                            title={p.role === 'admin' ? "Remove admin" : "Make admin"}
                          >
                            {p.role === 'admin' ? <Shield className="w-3 h-3" /> : <ShieldOff className="w-3 h-3" />}
                            {p.role || 'user'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          </div>
        )}

        {activeTab === 'cohorts' && (
          <div className="bg-white p-6 border-2 border-aiedu-navy shadow-[4px_4px_0px_#EAEAEA] rounded-none">
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-bold text-aiedu-navy flex items-center gap-2">Manage Master Cohorts</h2>
               <button onClick={fetchData} className="text-aiedu-navy hover:text-aiedu-aqua transition-colors"><RefreshCw className={`w-5 h-5 ${isLoadingData ? 'animate-spin' : ''}`} /></button>
             </div>
             
             <div className="mb-6 flex gap-2">
               <input 
                 type="text" 
                 value={newCohortName}
                 onChange={(e) => setNewCohortName(e.target.value)}
                 className="flex-1 border-2 border-aiedu-navy p-3 text-sm focus:outline-none focus:ring-0" 
                 placeholder="Enter new cohort name (e.g. Vibecoding Ohio 2026)"
                 onKeyDown={(e) => e.key === 'Enter' && createCohort()}
               />
               <button onClick={createCohort} className="bg-aiedu-aqua border-2 border-aiedu-navy px-6 py-3 font-bold uppercase tracking-wider text-sm hover:shadow-[4px_4px_0_#222244] hover:-translate-y-1 transition-all text-aiedu-navy flex items-center gap-2">
                 <Plus className="w-4 h-4" /> Add Cohort
               </button>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {masterCohorts.length === 0 && !isLoadingData && (
                  <div className="col-span-full py-8 text-center text-aiedu-navy/50 font-bold border-2 border-dashed border-aiedu-navy/20">No master cohorts created yet. Type above to add one.</div>
                )}
                {masterCohorts.map((c) => (
                  <div key={c.id} className="border-2 border-aiedu-navy p-4 flex justify-between items-center bg-gray-50 group hover:border-aiedu-aqua transition-colors">
                    <span className="font-bold text-aiedu-navy">{c.name}</span>
                    <button 
                      onClick={() => deleteCohort(c.id, c.name)}
                      className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
             </div>
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="bg-white p-6 border-2 border-aiedu-navy shadow-[4px_4px_0px_#EAEAEA] rounded-none">
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-bold text-aiedu-navy flex items-center gap-2">Cohort Addition Requests</h2>
               <button onClick={fetchData} className="text-aiedu-navy hover:text-aiedu-aqua transition-colors"><RefreshCw className={`w-5 h-5 ${isLoadingData ? 'animate-spin' : ''}`} /></button>
             </div>
             
             <div className="border border-aiedu-navy overflow-hidden">
                <table className="min-w-full divide-y divide-aiedu-navy">
                  <thead className="bg-aiedu-navy text-white text-left font-bold uppercase tracking-wider text-xs">
                    <tr>
                      <th className="px-4 py-3">Educator</th>
                      <th className="px-4 py-3">Current Cohort(s)</th>
                      <th className="px-4 py-3 text-aiedu-aqua">Requested Addition</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {cohortRequests.length === 0 && !isLoadingData && (
                      <tr><td colSpan={5} className="px-4 py-6 text-center text-aiedu-navy/50 font-bold">No cohort requests pending.</td></tr>
                    )}
                    {cohortRequests.map((req) => (
                      <tr key={req.id} className="text-sm font-medium text-aiedu-navy">
                        <td className="px-4 py-2">
                          <div className="font-bold">{req.profiles?.name}</div>
                          <div className="text-xs text-gray-500">{req.profiles?.email}</div>
                        </td>
                        <td className="px-4 py-2 text-gray-600">{req.profiles?.cohort || 'None'}</td>
                        <td className="px-4 py-2 font-bold text-aiedu-aqua">{req.requested_cohort}</td>
                        <td className="px-4 py-2">
                          <span className={`inline-block px-2 py-1 text-xs uppercase tracking-wider font-bold border-2 ${
                            req.status === 'approved' ? 'border-aiedu-aqua text-aiedu-aqua bg-aiedu-aqua/10' :
                            req.status === 'rejected' ? 'border-red-500 text-red-500 bg-red-50' :
                            'border-aiedu-mandarin text-aiedu-mandarin bg-aiedu-mandarin/10'
                          }`}>
                            {req.status}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-right">
                          {req.status === 'pending' && (
                            <div className="flex justify-end gap-2">
                              <button onClick={() => handleRequest(req, true)} className="p-1 px-3 bg-aiedu-aqua border-2 border-aiedu-navy hover:bg-aiedu-navy hover:text-white transition-colors text-xs font-bold uppercase tracking-wider">Approve</button>
                              <button onClick={() => handleRequest(req, false)} className="p-1 bg-white border-2 border-aiedu-navy hover:bg-gray-100 transition-colors text-xs font-bold uppercase tracking-wider text-aiedu-navy">Reject</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          </div>
        )}

        {activeTab === 'invites' && (
          <div className="bg-white p-6 border-2 border-aiedu-navy shadow-[4px_4px_0px_#EAEAEA] rounded-none">
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-bold text-aiedu-navy flex items-center gap-2">Sent Invitations</h2>
               <button onClick={fetchData} className="text-aiedu-navy hover:text-aiedu-aqua transition-colors"><RefreshCw className={`w-5 h-5 ${isLoadingData ? 'animate-spin' : ''}`} /></button>
             </div>
             
             <div className="border border-aiedu-navy overflow-hidden">
                <table className="min-w-full divide-y divide-aiedu-navy">
                  <thead className="bg-aiedu-navy text-white text-left font-bold uppercase tracking-wider text-xs">
                    <tr>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Cohort</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {existingInvites.length === 0 && !isLoadingData && (
                      <tr><td colSpan={4} className="px-4 py-6 text-center text-aiedu-navy/50 font-bold">No invites sent.</td></tr>
                    )}
                    {existingInvites.map((inv) => (
                      <tr key={inv.id} className="text-sm font-medium text-aiedu-navy">
                        <td className="px-4 py-2">{inv.email}</td>
                        <td className="px-4 py-2">{inv.first_name} {inv.last_name}</td>
                        <td className="px-4 py-2">{inv.cohort || '-'}</td>
                        <td className="px-4 py-2">
                          <span className={`inline-block px-2 py-1 text-xs uppercase tracking-wider font-bold border-2 ${inv.status === 'accepted' ? 'border-aiedu-aqua text-aiedu-aqua bg-aiedu-aqua/10' : 'border-aiedu-mandarin text-aiedu-mandarin bg-aiedu-mandarin/10'}`}>
                            {inv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          </div>
        )}

        {activeTab === 'upload' && (
          <div className="bg-white p-6 border-2 border-aiedu-navy shadow-[4px_4px_0px_#EAEAEA] rounded-none">
            <h2 className="text-xl font-bold text-aiedu-navy mb-2 flex items-center gap-2"><Upload className="w-5 h-5" /> Bulk Invite Educators</h2>
            <p className="text-sm text-aiedu-navy/70 mb-6 font-bold">Upload a CSV to invite users. Expected columns: First Name, Last Name, Email, Organization, Title, Cohort</p>
            
            <div className="flex items-center justify-center w-full mb-6">
              <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-32 border-2 border-aiedu-navy border-dashed cursor-pointer bg-gray-50 hover:bg-aiedu-aqua transition-colors">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className="w-8 h-8 mb-4 text-aiedu-navy" aria-hidden="true" />
                      <p className="mb-2 text-sm text-aiedu-navy"><span className="font-bold">Click to upload CSV</span></p>
                  </div>
                  <input id="dropzone-file" type="file" className="hidden" accept=".csv" onChange={handleFileUpload} />
              </label>
            </div>

            {invites.length > 0 && (
              <div className="space-y-4">
                <div className="flex justify-between items-center bg-aiedu-light-grey p-4 border-2 border-aiedu-navy">
                  <div className="flex items-center gap-2 font-bold text-aiedu-navy">
                    <Users className="w-5 h-5" />
                    <span>{invites.length} pending invitations found in file</span>
                  </div>
                  <button 
                    onClick={processInvites}
                    disabled={isUploading}
                    className="bg-aiedu-aqua border-2 border-aiedu-navy text-aiedu-navy font-bold py-2 px-6 shadow-[4px_4px_0_#222244] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#222244] transition-all uppercase tracking-wide text-sm disabled:opacity-50 flex items-center gap-2"
                  >
                    {isUploading ? <><RefreshCw className="w-4 h-4 animate-spin" /> Sending...</> : 'Send All Invites'}
                  </button>
                </div>

                <div className="border border-aiedu-navy overflow-hidden">
                  <table className="min-w-full divide-y divide-aiedu-navy">
                    <thead className="bg-aiedu-navy text-white text-left font-bold uppercase tracking-wider text-xs">
                      <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Organization</th>
                        <th className="px-4 py-3">Cohort</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {invites.slice(0, 5).map((invite, idx) => (
                        <tr key={idx} className="text-sm font-medium text-aiedu-navy">
                          <td className="px-4 py-2">{invite.first_name} {invite.last_name}</td>
                          <td className="px-4 py-2">{invite.email}</td>
                          <td className="px-4 py-2">{invite.organization}</td>
                          <td className="px-4 py-2">{invite.cohort}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {invites.length > 5 && (
                    <div className="bg-gray-50 border-t border-gray-200 px-4 py-2 text-xs font-bold text-gray-500 text-center uppercase">
                      + {invites.length - 5} more records
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
