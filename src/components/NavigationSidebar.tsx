import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Mail, Map as MapIcon, Settings, LogOut, LayoutDashboard, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export default function Sidebar() {
  const { session, isAdmin } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authStatus, setAuthStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const handleAuth = async (e: React.FormEvent, type: 'login' | 'register') => {
    e.preventDefault();
    if (!email || !password) return;
    
    setAuthStatus('loading');
    setErrorMessage('');

    let error;
    let isSignUpSuccessButNeedsEmailConfirmation = false;

    if (type === 'register') {
      const res = await supabase.auth.signUp({ email, password });
      error = res.error;
      
      // Supabase returns a user but no session if email confirmation is required
      if (!error && res.data.user && !res.data.session) {
        isSignUpSuccessButNeedsEmailConfirmation = true;
      }
    } else {
      const res = await supabase.auth.signInWithPassword({ email, password });
      error = res.error;
    }

    if (error) {
      console.error('Auth error:', error);
      // Make the invalid login credentials error friendlier
      if (error.message.includes('Invalid login credentials')) {
        setErrorMessage('Invalid login credentials. Have you clicked "Sign Up" first?');
      } else {
        setErrorMessage(error.message);
      }
      setAuthStatus('error');
    } else if (isSignUpSuccessButNeedsEmailConfirmation) {
      setErrorMessage('Registration successful! Please check your email to verify your account.');
      setAuthStatus('error'); // We'll hijack the error state just to show the green/positive message
    } else {
      setAuthStatus('idle');
      setEmail('');
      setPassword('');
    }
  };

  const navLinks = [
    { name: 'Network Map', path: '/', icon: MapIcon },
    { name: 'Messages', path: '/messages', icon: Mail },
    { name: 'My Profile', path: '/profile', icon: User },
  ];

  if (isAdmin) {
    navLinks.push({ name: 'Admin Dashboard', path: '/admin', icon: LayoutDashboard });
  }

  return (
    <div className="w-64 bg-aiedu-navy border-r-0 text-white flex flex-col h-full shrink-0">
      <div className="h-20 flex items-center px-6 border-b border-white/10">
        <img src="/logo.png" alt="aiEDU Logo" className="h-8 object-contain" />
      </div>

      <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-2 px-4">
        {navLinks.map((link) => {
          const isActive = location.pathname === link.path;
          return (
            <Link
              key={link.path}
              to={link.path}
              className={`flex items-center gap-3 px-3 py-2 transition-all font-bold 
                ${
                isActive 
                  ? 'bg-aiedu-aqua text-aiedu-navy rounded-none shadow-[4px_4px_0px_#FFFFFF] border-2 border-aiedu-navy' 
                  : 'text-gray-300 hover:text-white rounded-none hover:bg-white/5 border-2 border-transparent'
              }`}
            >
              <link.icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-sm">{link.name}</span>
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-white/10">
        {session ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 bg-white/5 p-3 border border-white/10">
              <div className="w-10 h-10 rounded-none bg-aiedu-aqua border-2 border-aiedu-navy shadow-[2px_2px_0px_#FFFFFF] flex items-center justify-center text-aiedu-navy font-bold truncate">
                {session.user?.user_metadata?.avatar_url ? (
                  <img src={session.user.user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  session.user?.email?.charAt(0).toUpperCase() || 'U'
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate text-white">{session.user?.user_metadata?.full_name || session.user?.email}</p>
                <p className="text-xs text-gray-400 truncate">{isAdmin ? 'Admin' : 'Educator'}</p>
              </div>
            </div>
            <button 
              onClick={handleSignOut}
              className="mt-1 w-full bg-transparent border-2 border-white/20 text-white hover:bg-white/10 font-bold px-3 py-2 text-sm flex items-center justify-center gap-2 transition-all"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-white/70 font-bold uppercase tracking-wider mb-1">Sign In / Register</p>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 bg-white/5 border border-white/20 text-white rounded-none focus:outline-none focus:border-aiedu-aqua text-sm transition-colors"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-white/5 border border-white/20 text-white rounded-none focus:outline-none focus:border-aiedu-aqua text-sm transition-colors"
            />
            
            <div className="flex gap-2 mt-1">
              <button
                onClick={(e) => handleAuth(e, 'login')}
                disabled={authStatus === 'loading' || !email || !password}
                className="flex-1 flex items-center justify-center gap-2 bg-white text-aiedu-navy border-2 border-aiedu-navy px-2 py-2 text-sm font-bold shadow-[4px_4px_0px_#00D9D3] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#00D9D3] transition-all disabled:opacity-50"
              >
                Sign In
              </button>
              <button
                onClick={(e) => handleAuth(e, 'register')}
                disabled={authStatus === 'loading' || !email || !password}
                className="flex-1 flex items-center justify-center gap-2 bg-aiedu-aqua text-aiedu-navy border-2 border-aiedu-navy px-2 py-2 text-sm font-bold shadow-[4px_4px_0px_#222244] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#222244] transition-all disabled:opacity-50"
              >
                Sign Up
              </button>
            </div>
            {authStatus === 'error' && (
              <div className={`p-2 border-2 mt-1 text-xs font-bold text-center ${errorMessage.includes('successful') ? 'bg-aiedu-aqua/20 border-aiedu-aqua text-white' : 'bg-red-500/10 border-red-500/50 text-red-200'}`}>
                {errorMessage || 'Authentication failed'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
