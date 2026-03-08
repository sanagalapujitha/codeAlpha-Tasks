
import React, { useEffect, useRef } from 'react';
import { Post, User } from '../types';
import PostCard from './PostCard';
import { db } from '../services/mockDb';

interface FeedProps {
  posts: Post[];
  currentUser: User;
  onRefresh: () => void;
  onUserClick: (userId: string) => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
}

const Feed: React.FC<FeedProps> = ({ 
  posts, 
  currentUser, 
  onRefresh, 
  onUserClick,
  hasMore,
  isLoadingMore,
  onLoadMore
}) => {
  const loaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          onLoadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (loaderRef.current) {
      observer.observe(loaderRef.current);
    }

    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, onLoadMore]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.4) {
        db.simulateActivity(currentUser.id);
      }
      onRefresh();
    }, 30000);

    return () => clearInterval(interval);
  }, [onRefresh, currentUser.id]);

  if (posts.length === 0 && !isLoadingMore) {
    return (
      <div className="bg-white p-12 rounded-[2.5rem] border border-slate-100 text-center shadow-xl shadow-blue-900/5">
        <div className="text-indigo-200 mb-6 flex justify-center">
          <div className="p-6 bg-indigo-50 rounded-full">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-indigo-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
            </svg>
          </div>
        </div>
        <h3 className="text-2xl font-black text-slate-800">No stories yet</h3>
        <p className="text-slate-500 mt-2 font-medium">Be the first to inspire the community!</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-3">
          <div className="w-1 h-6 bg-indigo-600 rounded-full"></div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Your Daily Feed</h2>
        </div>
        <div className="flex items-center gap-2 px-4 py-1.5 bg-white rounded-2xl border border-slate-100 shadow-sm">
           <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Live sync</span>
        </div>
      </div>
      
      <div className="space-y-6">
        {posts.map(post => (
          <PostCard 
            key={post.id} 
            post={post} 
            currentUser={currentUser} 
            onRefresh={onRefresh}
            onUserClick={onUserClick}
          />
        ))}
      </div>

      {/* Infinite Scroll Loader Sentinel */}
      <div ref={loaderRef} className="pt-4 pb-12">
        {isLoadingMore ? (
          <div className="space-y-6">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white/40 rounded-[2.5rem] border border-white p-8 animate-pulse shadow-sm">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-slate-200 rounded-2xl"></div>
                  <div className="space-y-2">
                    <div className="w-24 h-4 bg-slate-200 rounded-lg"></div>
                    <div className="w-16 h-3 bg-slate-100 rounded-lg"></div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="w-full h-4 bg-slate-200 rounded-lg"></div>
                  <div className="w-[90%] h-4 bg-slate-200 rounded-lg"></div>
                  <div className="w-[60%] h-4 bg-slate-200 rounded-lg"></div>
                </div>
              </div>
            ))}
            <div className="flex justify-center pt-4">
               <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] animate-pulse">
                 Uncovering more Talksy wisdom...
               </span>
            </div>
          </div>
        ) : !hasMore && posts.length > 0 ? (
          <div className="text-center py-10 px-8 bg-indigo-50/50 rounded-[2.5rem] border-2 border-dashed border-indigo-100">
             <div className="inline-block p-3 bg-white rounded-full mb-3 shadow-sm">
                <svg className="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
             </div>
             <p className="text-lg font-black text-indigo-900">You're all caught up!</p>
             <p className="text-sm font-bold text-indigo-400 mt-1 uppercase tracking-wider">No more stories for now ✨</p>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default Feed;
