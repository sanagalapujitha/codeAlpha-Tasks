
import React, { useState, useEffect, useRef } from 'react';
import { User, Notification } from '../types';
import { db } from '../services/mockDb';

interface NavbarProps {
  currentUser: User;
  onLogout: () => void;
  onNavigate: (page: 'feed' | 'profile' | 'explore', id?: string) => void;
  onProfile: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onPostClick?: (postId: string) => void;
}

const Navbar: React.FC<NavbarProps> = ({ 
  currentUser, 
  onLogout, 
  onNavigate, 
  onProfile,
  canGoBack,
  canGoForward,
  onBack,
  onForward
}) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateNotifications = () => {
      const all = db.getNotifications();
      setNotifications(all.filter(n => n.recipientId === currentUser.id));
    };

    updateNotifications();
    const interval = setInterval(updateNotifications, 5000);

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      clearInterval(interval);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [currentUser.id]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <nav className="fixed top-0 left-0 right-0 glass z-50 h-16 transition-all duration-300 border-b border-slate-200/50">
      <div className="max-w-5xl mx-auto px-6 h-full flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-1.5 group cursor-pointer" onClick={() => onNavigate('feed')}>
             <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200 group-hover:scale-105 transition-transform">
               <svg viewBox="0 0 24 24" className="w-5 h-5 text-white fill-current" xmlns="http://www.w3.org/2000/svg">
                 <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71L12 2z" />
               </svg>
             </div>
             <h1 className="text-xl font-extrabold tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
               TALKSY
             </h1>
          </div>
          
          <div className="hidden md:flex items-center bg-slate-100/50 p-1 rounded-full border border-slate-200/50">
            <button 
              onClick={() => onNavigate('feed')}
              className="px-5 py-1.5 rounded-full text-sm font-bold transition-all text-slate-600 hover:text-indigo-600 hover:bg-white"
            >
              Feed
            </button>
            <button 
              onClick={() => onNavigate('explore')}
              className="px-5 py-1.5 rounded-full text-sm font-bold transition-all text-slate-600 hover:text-indigo-600 hover:bg-white"
            >
              Explore
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden sm:flex items-center mr-2 border-r border-slate-200 pr-3 gap-1">
             <button onClick={onBack} disabled={!canGoBack} className="p-2 text-slate-400 hover:text-indigo-600 disabled:opacity-20 transition-colors">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
             </button>
             <button onClick={onForward} disabled={!canGoForward} className="p-2 text-slate-400 hover:text-indigo-600 disabled:opacity-20 transition-colors">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
             </button>
          </div>

          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 text-slate-400 hover:bg-slate-100 rounded-full transition-all relative"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 bg-rose-500 text-white text-[10px] font-bold h-4 w-4 flex items-center justify-center rounded-full border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                  <h3 className="font-bold text-slate-900">Notifications</h3>
                  <button onClick={() => db.markNotificationsAsRead(currentUser.id)} className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider hover:text-indigo-700">Clear</button>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-10 text-center">
                      <p className="text-slate-400 text-sm font-medium">All caught up! ✨</p>
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div 
                        key={n.id}
                        className={`p-4 flex gap-3 hover:bg-indigo-50/50 transition-colors border-b border-slate-50 last:border-0 ${!n.isRead ? 'bg-indigo-50/30' : ''}`}
                      >
                        <img src={n.senderAvatar} className="w-10 h-10 rounded-xl object-cover" />
                        <div>
                          <p className="text-sm text-slate-700 leading-snug"><span className="font-bold">@{n.senderUsername}</span> interacted.</p>
                          <p className="text-[10px] text-indigo-600 font-bold mt-1 uppercase tracking-wider">{n.type}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div 
            className="flex items-center gap-2.5 p-1 pr-3 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors cursor-pointer border border-slate-200"
            onClick={onProfile}
          >
            <img src={currentUser.profilePicture} className="w-8 h-8 rounded-full object-cover border-2 border-white shadow-sm" />
            <span className="text-sm font-bold text-slate-700 hidden sm:inline">@{currentUser.username}</span>
          </div>
          
          <button 
            onClick={onLogout} 
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all font-bold text-xs uppercase tracking-widest border border-transparent hover:border-rose-100"
          >
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
             </svg>
             <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
