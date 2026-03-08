
import React, { useState, useEffect, useMemo } from 'react';
import { User, Post } from '../types';
import { db } from '../services/mockDb';
import { geminiService } from '../services/geminiService';
import PostCard from './PostCard';

interface ProfileProps {
  userId: string;
  currentUser: User;
  onUserClick: (userId: string) => void;
  onPostAction: () => void;
  onUserUpdate: (updatedUser: User) => void;
}

const Profile: React.FC<ProfileProps> = ({ userId, currentUser, onUserClick, onPostAction, onUserUpdate }) => {
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isBioLoading, setIsBioLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Modal states
  const [isEditing, setIsEditing] = useState(false);
  const [userListType, setUserListType] = useState<'followers' | 'following' | null>(null);
  
  // Edit State
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editProfilePicture, setEditProfilePicture] = useState('');

  useEffect(() => {
    const targetUser = db.getUsers().find(u => u.id === userId);
    if (targetUser) {
      setUser(targetUser);
      const result = db.getPosts(0, 1000);
      setPosts(result.posts.filter(p => p.userId === userId));
      
      if (targetUser.id === currentUser.id) {
        setEditDisplayName(targetUser.displayName);
        setEditBio(targetUser.bio);
        setEditProfilePicture(targetUser.profilePicture);
      }
    }
  }, [userId, isRefreshing, currentUser.id]);

  // Calculate total likes across all user's posts
  const totalPulse = useMemo(() => {
    return posts.reduce((sum, post) => sum + (post.likes?.length || 0), 0);
  }, [posts]);

  const handleFollow = () => {
    const updatedUser = db.toggleFollow(currentUser.id, userId);
    if (updatedUser) {
      setIsRefreshing(!isRefreshing);
      onPostAction();
    }
  };

  const generateAIBio = async () => {
    setIsBioLoading(true);
    const keywords = prompt("Enter a few keywords about yourself (e.g. 'coding, sushi, hiking'):");
    if (keywords) {
      const bio = await geminiService.generateBio(keywords);
      const users = db.getUsers();
      const userIndex = users.findIndex(u => u.id === currentUser.id);
      if (userIndex !== -1) {
        const updatedUser = { ...users[userIndex], bio };
        users[userIndex] = updatedUser;
        db.saveUsers(users);
        onUserUpdate(updatedUser);
        setIsRefreshing(!isRefreshing);
      }
    }
    setIsBioLoading(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDisplayName.trim()) return;
    
    setIsSaving(true);
    await new Promise(resolve => setTimeout(resolve, 800));

    const users = db.getUsers();
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    if (userIndex !== -1) {
      const updatedUser = {
        ...users[userIndex],
        displayName: editDisplayName.trim(),
        bio: editBio.trim(),
        profilePicture: editProfilePicture.trim() || users[userIndex].profilePicture,
      };
      
      users[userIndex] = updatedUser;
      db.saveUsers(users);
      db.updateUserGlobalInfo(currentUser.id, updatedUser.displayName, updatedUser.profilePicture);
      onUserUpdate(updatedUser);
      
      setIsEditing(false);
      setIsSaving(false);
      setIsRefreshing(!isRefreshing);
      onPostAction();
    }
  };

  const getUserListData = () => {
    if (!user || !userListType) return [];
    const listIds = userListType === 'followers' ? user.followers : user.following;
    const allUsers = db.getUsers();
    return allUsers.filter(u => listIds.includes(u.id));
  };

  if (!user) return <div className="p-8 text-center font-bold">User not found</div>;

  const isMe = currentUser.id === user.id;
  const isFollowing = currentUser.following.includes(user.id);
  const userListData = getUserListData();

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
        <div className="h-48 bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-500 relative">
          <div className="absolute inset-0 bg-black/10"></div>
        </div>
        <div className="px-8 pb-10 relative">
          <div className="flex flex-col sm:flex-row items-end sm:items-center justify-between -mt-16 mb-8 gap-4">
            <div className="relative group">
              <img 
                src={user.profilePicture} 
                className="w-36 h-36 rounded-[2.5rem] border-[6px] border-white object-cover shadow-2xl bg-white group-hover:scale-105 transition-transform duration-500" 
                alt={user.displayName} 
              />
              <div className="absolute bottom-2 right-2 w-6 h-6 bg-emerald-500 border-4 border-white rounded-full"></div>
            </div>
            <div className="flex gap-3">
              {isMe ? (
                <div className="flex gap-2">
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="bg-white text-slate-700 font-black px-6 py-3 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-all shadow-lg shadow-slate-100/50 flex items-center gap-2 active:scale-95"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    Edit Profile
                  </button>
                  <button 
                    onClick={generateAIBio}
                    disabled={isBioLoading}
                    className="bg-indigo-50 text-indigo-600 font-black px-5 py-3 rounded-2xl border border-indigo-100 hover:bg-indigo-100 transition-all flex items-center gap-2 disabled:opacity-50 active:scale-95"
                    title="AI Magic Bio"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isBioLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </button>
                </div>
              ) : (
                <button 
                  onClick={handleFollow}
                  className={`px-10 py-3.5 rounded-2xl font-black transition-all shadow-xl active:scale-95 ${
                    isFollowing 
                      ? 'bg-slate-100 text-slate-500 hover:bg-slate-200' 
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-100'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">{user.displayName}</h2>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-lg text-sm">@{user.username}</p>
                <span className="text-slate-300">•</span>
                <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Joined {new Date(user.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            
            <p className="text-slate-700 leading-relaxed text-xl max-w-2xl font-medium">{user.bio}</p>

            {/* Impact Grid - The New Stats Section */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-8 border-t border-slate-50">
              <button 
                onClick={() => setUserListType('following')}
                className="flex flex-col items-center justify-center p-4 rounded-3xl hover:bg-indigo-50 transition-all border border-transparent hover:border-indigo-100 group"
              >
                <div className="p-2.5 bg-indigo-50 rounded-xl mb-3 group-hover:scale-110 transition-transform">
                  <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                </div>
                <p className="text-2xl font-black text-slate-900">{user.following.length}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Following</p>
              </button>

              <button 
                onClick={() => setUserListType('followers')}
                className="flex flex-col items-center justify-center p-4 rounded-3xl hover:bg-purple-50 transition-all border border-transparent hover:border-purple-100 group"
              >
                <div className="p-2.5 bg-purple-50 rounded-xl mb-3 group-hover:scale-110 transition-transform">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                </div>
                <p className="text-2xl font-black text-slate-900">{user.followers.length}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Followers</p>
              </button>

              <div className="flex flex-col items-center justify-center p-4 rounded-3xl bg-slate-50 border border-slate-100">
                <div className="p-2.5 bg-white rounded-xl mb-3 shadow-sm">
                  <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg>
                </div>
                <p className="text-2xl font-black text-slate-900">{posts.length}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Total Posts</p>
              </div>

              <div className="flex flex-col items-center justify-center p-4 rounded-3xl bg-rose-50 border border-rose-100 group">
                <div className="p-2.5 bg-white rounded-xl mb-3 shadow-sm group-hover:animate-bounce">
                  <svg className="w-5 h-5 text-rose-500 fill-rose-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" /></svg>
                </div>
                <p className="text-2xl font-black bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent">{totalPulse}</p>
                <p className="text-[10px] font-black text-rose-400 uppercase tracking-[0.15em]">Total Pulse</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Followers/Following Modal */}
      {userListType && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[70] flex items-center justify-center px-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
            <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-xl font-black text-slate-900 capitalize flex items-center gap-2">
                <span className="w-2 h-2 bg-indigo-600 rounded-full"></span>
                {userListType}
              </h3>
              <button 
                onClick={() => setUserListType(null)} 
                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2 hide-scrollbar">
              {userListData.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-slate-300 font-black uppercase tracking-[0.2em] text-xs">Connecting minds...</p>
                </div>
              ) : (
                userListData.map(u => (
                  <div 
                    key={u.id} 
                    onClick={() => {
                      onUserClick(u.id);
                      setUserListType(null);
                    }}
                    className="flex items-center gap-4 p-4 hover:bg-indigo-50/50 rounded-2xl cursor-pointer transition-all group"
                  >
                    <img src={u.profilePicture} className="w-12 h-12 rounded-xl object-cover shadow-sm group-hover:rotate-3 transition-transform" />
                    <div className="flex-1">
                      <p className="font-extrabold text-slate-900 text-sm group-hover:text-indigo-600 transition-colors">@{u.username}</p>
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{u.displayName}</p>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <svg className="h-5 w-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[60] flex items-center justify-center px-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-2xl font-black text-slate-900">Refine Identity</h3>
              <button 
                onClick={() => setIsEditing(false)} 
                className="p-2.5 hover:bg-slate-200 rounded-full transition-colors"
                disabled={isSaving}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="p-8 space-y-6">
              <div className="flex items-center gap-6 p-6 bg-indigo-50/30 rounded-3xl border border-indigo-100/30">
                <div className="relative group">
                  <img 
                    src={editProfilePicture || user.profilePicture} 
                    className="w-24 h-24 rounded-2xl object-cover shadow-xl border-4 border-white"
                    alt="Preview" 
                  />
                  <div className="absolute -bottom-2 -right-2 bg-indigo-600 text-white p-2 rounded-xl shadow-lg border-2 border-white">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1.5">Avatar Sync</p>
                  <p className="text-sm font-bold text-slate-600 leading-snug">Updating your visual identity helps friends recognize you across Talksy.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 ml-1">Display Name</label>
                  <input 
                    type="text"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:outline-none focus:ring-4 focus:ring-indigo-100 transition-all text-slate-900 font-black bg-slate-50/50"
                    placeholder="E.g. Alex Rivers"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 ml-1">Professional Bio</label>
                  <textarea 
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:outline-none focus:ring-4 focus:ring-indigo-100 transition-all resize-none text-slate-900 font-bold bg-slate-50/50"
                    rows={3}
                    placeholder="Tell your story to the world..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 ml-1">Avatar Source URL</label>
                  <input 
                    type="text"
                    value={editProfilePicture}
                    onChange={(e) => setEditProfilePicture(e.target.value)}
                    className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:outline-none focus:ring-4 focus:ring-indigo-100 transition-all text-slate-900 font-bold bg-slate-50/50"
                    placeholder="https://images.unsplash.com/..."
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-4">
                <button 
                  type="button"
                  onClick={() => setIsEditing(false)}
                  disabled={isSaving}
                  className="flex-1 px-6 py-4 rounded-2xl font-black text-[12px] uppercase tracking-widest text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 transition-all disabled:opacity-50"
                >
                  Discard
                </button>
                <button 
                  type="submit"
                  disabled={isSaving || !editDisplayName.trim()}
                  className="flex-1 sparkle-button px-6 py-4 rounded-2xl font-black text-[12px] uppercase tracking-widest text-white bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {isSaving ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Updating...
                    </>
                  ) : 'Confirm Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex items-center gap-3 px-4">
          <div className="w-1.5 h-6 bg-indigo-600 rounded-full"></div>
          <h3 className="text-xl font-black text-slate-900">Personal Timeline</h3>
        </div>
        
        {posts.length > 0 ? (
          <div className="space-y-6">
            {posts.map(post => (
              <PostCard 
                key={post.id} 
                post={post} 
                currentUser={currentUser} 
                onRefresh={() => setIsRefreshing(!isRefreshing)} 
                onUserClick={onUserClick}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white p-20 rounded-[3rem] border border-slate-100 text-center shadow-sm">
             <div className="p-5 bg-slate-50 rounded-full inline-block mb-4">
                <svg className="w-10 h-10 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
             </div>
             <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-xs">Awaiting the first spark of inspiration</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
