
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User, Post, AuthState } from './types';
import { db } from './services/mockDb';
import { geminiService, SearchResult } from './services/geminiService';
import Navbar from './components/Navbar';
import Auth from './components/Auth';
import Feed from './components/Feed';
import Profile from './components/Profile';
import CreatePost from './components/CreatePost';

type PageState = {
  page: 'feed' | 'profile' | 'explore';
  id?: string | null;
  historyIndex: number;
};

const POSTS_PER_PAGE = 5;

const App: React.FC = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
  });
  
  const [currentPage, setCurrentPage] = useState<'feed' | 'profile' | 'explore'>('feed');
  const [viewedProfileId, setViewedProfileId] = useState<string | null>(null);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [maxHistoryIndex, setMaxHistoryIndex] = useState(0);
  
  // Feed & Infinite Scroll State
  const [posts, setPosts] = useState<Post[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const pageRef = useRef(0);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [searchImage, setSearchImage] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const searchIdRef = useRef(0);

  // Initialize data and handle browser history
  useEffect(() => {
    // Session Recovery: Load user from localStorage on mount
    const storedUserStr = localStorage.getItem('talksy_current_user');
    if (storedUserStr) {
      try {
        const user = JSON.parse(storedUserStr);
        if (user && user.token) {
          // Verify user still exists in DB
          const dbUsers = db.getUsers();
          const existingUser = dbUsers.find(u => u.id === user.id);
          if (existingUser) {
            setAuthState({ user: { ...existingUser, token: user.token }, isAuthenticated: true });
          } else {
            localStorage.removeItem('talksy_current_user');
          }
        } else {
          localStorage.removeItem('talksy_current_user');
        }
      } catch (e) {
        localStorage.removeItem('talksy_current_user');
      }
    }

    const result = db.getPosts(0, POSTS_PER_PAGE);
    setPosts(result.posts);
    setHasMore(result.hasMore);
    pageRef.current = POSTS_PER_PAGE;

    if (!window.history.state) {
      window.history.replaceState({ page: 'feed', id: null, historyIndex: 0 }, '');
    }

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as PageState;
      if (state) {
        setCurrentPage(state.page);
        setViewedProfileId(state.id || null);
        setHistoryIndex(state.historyIndex);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Debounced Search Effect
  useEffect(() => {
    if (currentPage !== 'explore') return;

    if (!searchQuery.trim()) {
      setSearchResult(null);
      setSearchImage(null);
      setIsSearching(false);
      return;
    }

    // Set a timeout to trigger search after 800ms of inactivity
    const timer = setTimeout(() => {
      executeSearch(searchQuery);
    }, 800);

    return () => clearTimeout(timer);
  }, [searchQuery, currentPage]);

  const loadMorePosts = useCallback(() => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    setTimeout(() => {
      const result = db.getPosts(pageRef.current, POSTS_PER_PAGE);
      setPosts(prev => [...prev, ...result.posts]);
      setHasMore(result.hasMore);
      pageRef.current += POSTS_PER_PAGE;
      setIsLoadingMore(false);
    }, 800);
  }, [isLoadingMore, hasMore]);

  const refreshPosts = useCallback(() => {
    const result = db.getPosts(0, Math.max(pageRef.current, POSTS_PER_PAGE));
    setPosts(result.posts);
    setHasMore(result.hasMore);
  }, []);

  const handleLogin = (user: User) => {
    // Persistence: Store session in localStorage
    localStorage.setItem('talksy_current_user', JSON.stringify(user));
    setAuthState({ user, isAuthenticated: true });
    window.history.replaceState({ page: 'feed', id: null, historyIndex: 0 }, '');
    setHistoryIndex(0);
    setMaxHistoryIndex(0);
    setCurrentPage('feed');
    setViewedProfileId(null);
  };

  const handleLogout = () => {
    // Explicit Logout: Clear state and localStorage
    localStorage.removeItem('talksy_current_user');
    setAuthState({ user: null, isAuthenticated: false });
    window.history.pushState(null, '', '/');
    setCurrentPage('feed');
  };

  const navigateTo = (page: 'feed' | 'profile' | 'explore', id: string | null = null) => {
    if (currentPage === page && viewedProfileId === id) return;
    const newIndex = historyIndex + 1;
    const newState: PageState = { page, id, historyIndex: newIndex };
    window.history.pushState(newState, '');
    setCurrentPage(page);
    setViewedProfileId(id);
    setHistoryIndex(newIndex);
    setMaxHistoryIndex(newIndex);
    if (page !== 'explore') {
      setSearchQuery('');
      setSearchResult(null);
      setSearchImage(null);
    }
  };

  const executeSearch = async (query: string) => {
    if (!query.trim()) return;
    
    const currentSearchId = ++searchIdRef.current;
    
    setIsSearching(true);
    
    try {
      const [result, imageUrl] = await Promise.all([
        geminiService.aiSearch(query),
        geminiService.generateImage(query)
      ]);
      
      if (currentSearchId === searchIdRef.current) {
        setSearchResult(result);
        setSearchImage(imageUrl);
        setIsSearching(false);
      }
    } catch (err) {
      console.error("Search execution failed", err);
      if (currentSearchId === searchIdRef.current) {
        setIsSearching(false);
      }
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(searchQuery);
  };

  const handleUserUpdate = (updatedUser: User) => {
    // Profile Sync: Update state and active session in localStorage
    setAuthState(prev => ({ ...prev, user: updatedUser }));
    localStorage.setItem('talksy_current_user', JSON.stringify(updatedUser));
  };

  const imagePosts = posts.filter(p => !!p.image);

  if (!authState.isAuthenticated) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen">
      <Navbar 
        currentUser={authState.user!} 
        onLogout={handleLogout} 
        onNavigate={navigateTo}
        onProfile={() => navigateTo('profile', authState.user!.id)}
        canGoBack={historyIndex > 0}
        canGoForward={historyIndex < maxHistoryIndex}
        onBack={() => window.history.back()}
        onForward={() => window.history.forward()}
      />

      <main className="max-w-5xl mx-auto pt-24 px-6 pb-20 animate-in fade-in duration-700">
        {currentPage === 'feed' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-8 space-y-8">
              <CreatePost currentUser={authState.user!} onPostCreated={refreshPosts} />
              <Feed 
                posts={posts} 
                currentUser={authState.user!} 
                onRefresh={refreshPosts}
                onUserClick={(uid) => navigateTo('profile', uid)}
                hasMore={hasMore}
                isLoadingMore={isLoadingMore}
                onLoadMore={loadMorePosts}
              />
            </div>
            
            <div className="hidden md:block md:col-span-4 sticky top-24 h-fit space-y-8">
              <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-100/50">
                <h3 className="text-lg font-black text-slate-800 mb-5 flex items-center gap-2">
                  Discover Minds
                </h3>
                <div className="space-y-5">
                  {db.getUsers().filter(u => u.id !== authState.user?.id).slice(0, 4).map(user => (
                    <div key={user.id} className="flex items-center justify-between group">
                      <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigateTo('profile', user.id)}>
                        <img src={user.profilePicture} className="w-11 h-11 rounded-2xl object-cover shadow-sm group-hover:scale-105 transition-transform" />
                        <div>
                          <p className="font-bold text-sm text-slate-800">@{user.username}</p>
                          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Creator</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => { db.toggleFollow(authState.user!.id, user.id); refreshPosts(); }}
                        className={`text-[11px] px-4 py-2 rounded-xl font-black transition-all ${
                          authState.user?.following.includes(user.id) ? 'bg-slate-100 text-slate-500' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                        }`}
                      >
                        {authState.user?.following.includes(user.id) ? 'FOLLOWING' : 'FOLLOW'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[11px] font-bold text-slate-300 tracking-widest text-center uppercase">Talksy © 2024</p>
            </div>
          </div>
        )}

        {currentPage === 'profile' && viewedProfileId && (
          <Profile 
            userId={viewedProfileId} 
            currentUser={authState.user!} 
            onUserClick={(uid) => navigateTo('profile', uid)}
            onPostAction={refreshPosts}
            onUserUpdate={handleUserUpdate}
          />
        )}

        {currentPage === 'explore' && (
          <div className="max-w-4xl mx-auto space-y-12">
            <div className="relative p-12 rounded-[3.5rem] bg-indigo-600 text-white shadow-2xl shadow-indigo-200 overflow-hidden flex flex-col items-center text-center">
              <div className="relative z-10 space-y-6">
                <div className="inline-block px-4 py-1.5 bg-white/20 backdrop-blur rounded-full text-xs font-black tracking-widest uppercase">AI Intelligence</div>
                <h2 className="text-5xl font-black tracking-tight leading-tight">What's on your mind?</h2>
                <p className="text-indigo-100 text-lg font-medium max-w-lg mx-auto">Access real-time information and visuals through Talksy's AI engine.</p>
                
                <form onSubmit={handleSearchSubmit} className="flex gap-2 p-2 bg-white rounded-3xl shadow-xl w-full max-w-2xl mt-8 mx-auto border-4 border-white/20">
                  <input 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search trends, tech, or world news..."
                    className="flex-1 px-6 py-4 rounded-2xl bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                  />
                  <button 
                    type="submit"
                    disabled={isSearching || !searchQuery.trim()}
                    className="sparkle-button bg-indigo-600 text-white px-8 rounded-2xl font-black hover:bg-indigo-700 transition-all shadow-lg active:scale-95 disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSearching ? 'Synthesizing...' : 'Discover'}
                    {!isSearching && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}
                  </button>
                </form>
                
                {searchQuery.trim() && !isSearching && !searchResult && (
                  <p className="text-indigo-200 text-xs font-black uppercase tracking-widest animate-pulse">
                    Waiting for you to stop typing...
                  </p>
                )}
              </div>
              <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500 rounded-full blur-[100px] opacity-50 -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500 rounded-full blur-[100px] opacity-40 -ml-32 -mb-32"></div>
            </div>

            {searchResult && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="lg:col-span-7 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-100">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 shadow-inner">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71L12 2z" /></svg>
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-900">Talksy Intelligence</h3>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Verified Insights</p>
                    </div>
                  </div>
                  
                  <div className="text-slate-700 text-xl leading-relaxed whitespace-pre-wrap font-medium border-l-4 border-indigo-100 pl-8 mb-10">
                    {searchResult.text}
                  </div>
                  
                  {searchResult.sources.length > 0 && (
                    <div className="pt-8 border-t border-slate-50">
                      <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-6">Discovery Sources</p>
                      <div className="flex flex-wrap gap-3">
                        {searchResult.sources.map((source, idx) => (
                          <a 
                            key={idx} 
                            href={source.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="px-5 py-2.5 bg-slate-50 border border-slate-100 rounded-2xl text-[12px] font-extrabold text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 hover:border-indigo-100 transition-all flex items-center gap-2.5 shadow-sm"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                            {source.title.slice(0, 30)}...
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 space-y-6">
                   <div className="bg-white p-6 rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden relative group">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">AI Visualization</p>
                      {searchImage ? (
                        <div className="relative rounded-[2rem] overflow-hidden shadow-2xl animate-in zoom-in duration-500">
                          <img src={searchImage} alt="Generated visual" className="w-full h-auto object-cover hover:scale-105 transition-transform duration-700" />
                          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent">
                             <p className="text-[10px] text-white/80 font-bold uppercase tracking-widest">Generated for: {searchQuery}</p>
                          </div>
                        </div>
                      ) : isSearching ? (
                        <div className="w-full aspect-square bg-slate-50 rounded-[2.5rem] flex flex-col items-center justify-center gap-4 border-2 border-dashed border-slate-200">
                           <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                           <p className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">Rendering Reality...</p>
                        </div>
                      ) : (
                        <div className="w-full aspect-square bg-slate-50 rounded-[2.5rem] flex flex-col items-center justify-center gap-4 border border-slate-100">
                           <svg className="w-12 h-12 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                           <p className="text-xs font-bold text-slate-300 uppercase tracking-widest">Waiting for search...</p>
                        </div>
                      )}
                   </div>
                </div>
              </div>
            )}
            
            <div className="space-y-8">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-2xl font-black text-slate-900">Visual Stories</h3>
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest bg-indigo-50 px-3 py-1 rounded-full">Trending Now</span>
              </div>
              <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
                {imagePosts.length > 0 ? (
                  imagePosts.map(post => (
                    <div 
                      key={post.id} 
                      onClick={() => navigateTo('profile', post.userId)}
                      className="break-inside-avoid group relative rounded-[2.5rem] overflow-hidden border border-white shadow-xl hover:shadow-2xl transition-all cursor-pointer bg-white"
                    >
                      <img src={post.image} className="w-full h-auto object-cover group-hover:scale-110 transition-transform duration-700" alt="Visual post" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-6 flex flex-col justify-end">
                        <div className="flex items-center gap-3 mb-2">
                          <img src={post.userAvatar} className="w-8 h-8 rounded-full border border-white/50" alt={post.username} />
                          <span className="text-sm font-bold text-white">@{post.username}</span>
                        </div>
                        <p className="text-xs text-white/90 font-medium line-clamp-2">{post.content}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full py-20 text-center">
                    <p className="text-slate-400 font-black uppercase tracking-widest text-sm">No visual stories yet. Be the first!</p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-2xl font-black text-slate-900 px-2">Rising Personalities</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {db.getUsers().slice(0, 3).map(user => (
                  <div key={user.id} onClick={() => navigateTo('profile', user.id)} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-lg hover:shadow-indigo-100 transition-all cursor-pointer text-center group">
                    <img src={user.profilePicture} className="w-24 h-24 rounded-[2rem] mx-auto object-cover mb-4 group-hover:scale-105 transition-transform shadow-md" />
                    <h4 className="font-black text-slate-900">@{user.username}</h4>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Creator</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
