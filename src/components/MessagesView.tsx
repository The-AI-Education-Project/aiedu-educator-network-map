import React, { useState, useEffect } from 'react';
import { Send, User, Search, MessageSquare } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { MOCK_PROFILES } from '../lib/mockData';
import { useSearchParams } from 'react-router-dom';
import { escapeHtml } from '../lib/sanitize';

// Simulated DB for the demo environment to hold state across navigating
const IN_MEMORY_MESSAGES: Record<string, any[]> = {};

export default function MessagesView() {
  const { session } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const initialUserId = searchParams.get('userId');
  const [activeContactId, setActiveContactId] = useState<string | null>(initialUserId);
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Sync active contact to URL for sharing/refreshing
  useEffect(() => {
    if (activeContactId) {
      setSearchParams({ userId: activeContactId });
    }
  }, [activeContactId, setSearchParams]);

  // Available contacts (everyone else)
  const contacts = MOCK_PROFILES.filter(p => p.id !== session?.user?.id);

  const filteredContacts = contacts.filter(contact => 
    contact.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (contact.cohort?.toLowerCase() || '').includes(searchQuery.toLowerCase())
  );

  const activeContact = contacts.find(c => c.id === activeContactId);

  // Load chat history when active contact changes
  useEffect(() => {
    if (activeContactId && session?.user?.id) {
       const convoKey = [session.user.id, activeContactId].sort().join(':');
       
       if (!IN_MEMORY_MESSAGES[convoKey]) {
         // Create a simulated initial greeting for demo purposes
         IN_MEMORY_MESSAGES[convoKey] = [
           { 
             id: 1, 
             senderId: activeContactId, 
             text: `Hi there! I saw you on the aiEDU Map. I'd love to connect!`, 
             timestamp: new Date(Date.now() - 3600000).toISOString() 
           }
         ];
       }
       
       setMessages(IN_MEMORY_MESSAGES[convoKey]);
    }
  }, [activeContactId, session]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !activeContactId || !session?.user?.id) return;

    const newMessage = {
      id: Date.now(),
      senderId: session.user.id,
      text: messageText,
      timestamp: new Date().toISOString()
    };

    const convoKey = [session.user.id, activeContactId].sort().join(':');
    const updatedMessages = [...messages, newMessage];
    
    IN_MEMORY_MESSAGES[convoKey] = updatedMessages;
    setMessages(updatedMessages);
    setMessageText('');
  };

  if (!session) {
    return (
      <div className="flex-1 p-8 bg-gray-50 h-full flex flex-col items-center justify-center text-center">
        <div className="w-20 h-20 bg-aiedu-aqua text-aiedu-navy border-2 border-aiedu-navy shadow-[4px_4px_0px_#222244] flex items-center justify-center mb-6 skew-x-[-5deg]">
          <MessageSquare className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-bold text-aiedu-navy mb-4">Sign in Required</h2>
        <p className="text-aiedu-navy/70 max-w-md text-lg">Please sign in to access your direct messages and network with educators.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex h-full bg-gray-50 overflow-hidden font-sans">
      
      {/* Sidebar: Contact List */}
      <div className="w-80 bg-white border-r-2 border-aiedu-navy flex flex-col shrink-0 z-10 shadow-[4px_0_0_#EAEAEA]">
        <div className="p-4 border-b-2 border-aiedu-navy bg-aiedu-light-grey">
          <h2 className="text-xl font-bold text-aiedu-navy mb-4">Messages</h2>
          <div className="relative">
            <input 
              type="text" 
              placeholder="Search educators..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border-2 border-aiedu-navy rounded-none text-sm focus:outline-none focus:ring-0 focus:border-aiedu-aqua shadow-[2px_2px_0_#222244] transition-colors"
            />
            <Search className="w-4 h-4 text-aiedu-navy/50 absolute left-3 top-2.5" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredContacts.length === 0 ? (
            <div className="p-4 text-center text-sm font-bold text-aiedu-navy/50 uppercase tracking-wide mt-4">
              No contacts found
            </div>
          ) : (
            filteredContacts.map(contact => (
              <button
                key={contact.id}
                onClick={() => setActiveContactId(contact.id)}
                className={`w-full text-left p-4 border-b-2 border-aiedu-light-grey flex items-start gap-3 hover:bg-aiedu-aqua/10 transition-colors ${activeContactId === contact.id ? 'bg-aiedu-aqua/20 border-l-4 border-l-aiedu-aqua' : ''}`}
              >
                <div className="w-10 h-10 bg-aiedu-light-grey border-2 border-aiedu-navy shrink-0 flex items-center justify-center overflow-hidden shadow-[2px_2px_0_#222244]">
                  {contact.avatar_url ? (
                    <img src={contact.avatar_url} alt={contact.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5 text-aiedu-navy/40" />
                  )}
                </div>
                <div className="flex-1 overflow-hidden">
                  <h3 className="font-bold text-aiedu-navy truncate pr-2">{contact.name}</h3>
                  <p className="text-xs text-aiedu-navy/70 truncate font-semibold">{contact.title}</p>
                  <span className="inline-block mt-1 px-1.5 py-0.5 bg-aiedu-light-grey border border-aiedu-navy text-[10px] font-bold text-aiedu-navy uppercase tracking-wider truncate max-w-full">
                    {contact.cohort || 'No Cohort'}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-gray-50 relative">
        {activeContactId && activeContact ? (
          <>
            {/* Chat header */}
            <div className="px-6 py-4 bg-white border-b-2 border-aiedu-navy flex items-center gap-4 shrink-0 shadow-[0_4px_0_#EAEAEA] z-0">
              <div className="w-12 h-12 bg-aiedu-light-grey border-2 border-aiedu-navy shrink-0 flex items-center justify-center overflow-hidden shadow-[2px_2px_0_#222244]">
                {activeContact.avatar_url ? (
                  <img src={activeContact.avatar_url} alt={activeContact.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6 text-aiedu-navy/40" />
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold text-aiedu-navy">{activeContact.name}</h2>
                <p className="text-sm font-bold text-aiedu-mandarin">{activeContact.title} • {activeContact.location_name}</p>
              </div>
            </div>

            {/* Message Feed */}
            <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-4">
              {messages.map(msg => {
                const isMe = msg.senderId === session.user.id;
                return (
                  <div key={msg.id} className={`flex flex-col max-w-[75%] ${isMe ? 'self-end items-end' : 'self-start items-start'}`}>
                    <div className={`p-4 border-2 border-aiedu-navy text-sm shadow-[4px_4px_0_#222244] ${isMe ? 'bg-aiedu-aqua text-aiedu-navy' : 'bg-white text-aiedu-navy'}`}>
                      {escapeHtml(msg.text)}
                    </div>
                    <span className="text-[10px] uppercase font-bold text-aiedu-navy/50 mt-1 tracking-wider">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Input Form */}
            <div className="p-4 bg-white border-t-2 border-aiedu-navy shrink-0 z-0">
              <form onSubmit={handleSend} className="flex gap-4">
                <input 
                  type="text" 
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={`Chat with ${activeContact.name}...`}
                  className="flex-1 px-4 py-3 border-2 border-aiedu-navy bg-gray-50 focus:outline-none focus:bg-white focus:shadow-[4px_4px_0_#00D9D3] transition-all rounded-none font-medium"
                />
                <button 
                  type="submit"
                  disabled={!messageText.trim()}
                  className="bg-aiedu-mandarin text-white p-3 border-2 border-aiedu-navy shadow-[4px_4px_0_#222244] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#222244] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-bold uppercase text-sm tracking-wide"
                >
                  <Send className="w-5 h-5" /> Send
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-24 h-24 bg-white border-2 border-aiedu-navy shadow-[4px_4px_0px_#EAEAEA] flex items-center justify-center mb-6 skew-x-[5deg]">
              <MessageSquare className="w-10 h-10 text-aiedu-navy/40" />
            </div>
            <h2 className="text-2xl font-bold text-aiedu-navy mb-2">Your Conversations</h2>
            <p className="text-aiedu-navy/70 max-w-md font-medium">
              Select an educator from the sidebar to view their profile or start a new direct message thread.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
