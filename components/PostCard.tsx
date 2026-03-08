import React, { useState } from 'react';
import { Post, User, Comment } from '../types';
import { db } from '../services/mockDb';
import { geminiService } from '../services/geminiService';

interface PostCardProps {
  post: Post;
  currentUser: User;
  onRefresh: () => void;
  onUserClick: (userId: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, currentUser, onRefresh, onUserClick }) => {
  const [showComments, setShowComments] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const isLiked = post.likes.includes(currentUser.id);
  const comments = db.getComments().filter(c => c.postId === post.id);

  const postUrl = `https://talksy.io/posts/${post.id}`;

  const handleLike = () => {
    db.toggleLikePost(post.id, currentUser.id);
    onRefresh();
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmittingComment(true);
    setTimeout(() => {
      db.addComment({
        postId: post.id,
        userId: currentUser.id,
        username: currentUser.username,
        userAvatar: currentUser.profilePicture,
        content: newComment.trim(),
      });
      setNewComment('');
      setIsSubmittingComment(false);
      onRefresh();
    }, 300);
  };

  const handleAiComment = async () => {
    setIsAiLoading(true);
    const commentText = await geminiService.generateAIComment(post.content);
    db.addComment({
      postId: post.id,
      userId: 'talksy_bot',
      username: 'Talksy_AI',
      userAvatar: 'https://picsum.photos/seed/bot/200',
      content: commentText,
    });
    setIsAiLoading(false);
    onRefresh();
    setShowComments(true);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(postUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOptions = [
    { 
      name: 'X / Twitter', 
      icon: <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932L18.901 1.153ZM17.61 20.644h2.039L6.486 3.24H4.298L17.61 20.644Z" />,
      url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(post.content.slice(0, 100))}...&url=${encodeURIComponent(postUrl)}`
    },
    { 
      name: 'LinkedIn', 
      icon: <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />,
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl)}`
    },
    { 
      name: 'WhatsApp', 
      icon: <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.246 2.248 3.484 5.232 3.481 8.412-.003 6.557-5.338 11.892-11.893 11.892-1.997-.001-3.951-.5-5.688-1.448l-6.306 1.656zm6.29-4.464c1.56.928 3.091 1.403 4.66 1.403 5.463 0 9.894-4.436 9.896-9.896.002-2.651-1.03-5.144-2.902-7.016-1.872-1.871-4.364-2.903-7.015-2.903-5.463 0-9.893 4.43-9.896 9.896-.001 1.748.46 3.447 1.332 4.937l-1.011 3.693 3.936-1.014zm11.372-5.119c-.046-.076-.171-.122-.358-.214-.187-.093-1.107-.546-1.279-.609-.172-.062-.297-.093-.421.093-.124.187-.482.609-.591.734-.109.124-.219.141-.406.046-.187-.093-.788-.291-1.502-.928-.556-.496-.93-1.108-1.039-1.295-.109-.187-.012-.288.081-.38.084-.083.187-.219.281-.328.093-.109.124-.187.187-.312.062-.124.031-.234-.016-.328-.046-.093-.421-1.016-.577-1.391-.152-.366-.312-.317-.421-.322-.109-.004-.234-.005-.358-.005s-.328.046-.5.234c-.172.187-.656.641-.656 1.562s.672 1.812.766 1.938c.093.124 1.321 2.016 3.197 2.825.446.193.795.308 1.066.393.448.142.855.122 1.177.074.359-.054 1.107-.453 1.263-.89.156-.437.156-.812.109-.89z" />,
      url: `https://wa.me/?text=${encodeURIComponent(post.content.slice(0, 100))}... ${encodeURIComponent(postUrl)}`
    }
  ];

  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-blue-900/5 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500 hover:shadow-2xl transition-all group">
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div 
            className="flex items-center gap-3.5 cursor-pointer group/user" 
            onClick={() => onUserClick(post.userId)}
          >
            <img 
              src={post.userAvatar} 
              className="w-12 h-12 rounded-2xl object-cover shadow-sm group-hover/user:scale-110 transition-transform duration-300 ring-2 ring-transparent group-hover/user:ring-blue-100" 
              alt={post.username}
            />
            <div>
              <p className="font-extrabold text-slate-900 group-hover/user:text-blue-600 transition-colors">@{post.username}</p>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Member</p>
            </div>
          </div>
          
          {post.userId === currentUser.id && (
            <button 
              onClick={() => setIsEditing(!isEditing)} 
              className="p-2.5 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
              </svg>
            </button>
          )}
        </div>

        <div className="space-y-6 mb-8">
          <p className="text-slate-800 text-xl leading-relaxed whitespace-pre-wrap font-medium">{post.content}</p>
          {post.image && (
            <div className="rounded-[2rem] overflow-hidden border border-slate-50 shadow-inner transition-all duration-500">
              <img src={post.image} alt="Post content" className="w-full h-auto max-h-[550px] object-cover" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-slate-50">
          <button 
            onClick={handleLike} 
            className={`flex items-center gap-2 transition-all font-black text-[12px] uppercase tracking-wider px-4 py-2 rounded-xl ${isLiked ? 'text-rose-500 bg-rose-50' : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50/50'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            {post.likes.length}
          </button>

          <button 
            onClick={() => setShowComments(!showComments)} 
            className={`flex items-center gap-2 font-black text-[12px] uppercase tracking-wider px-4 py-2 rounded-xl transition-all ${showComments ? 'text-blue-600 bg-blue-50' : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50/50'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.827-1.213L3 21l1.33-3.97A9.863 9.863 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {post.commentsCount}
          </button>

          <button 
            onClick={() => setShowShareModal(true)} 
            className="flex items-center gap-2 font-black text-[12px] uppercase tracking-wider px-4 py-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/50 transition-all"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            Share
          </button>

          <button 
            onClick={handleAiComment}
            disabled={isAiLoading}
            className="sparkle-button ml-auto flex items-center gap-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-[12px] uppercase tracking-widest px-5 py-2.5 rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
          >
            <svg className={`h-5 w-5 ${isAiLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {isAiLoading ? 'AI Thinking...' : 'AI Perspective'}
          </button>
        </div>
      </div>

      {showComments && (
        <div className="bg-slate-50/50 px-8 py-8 border-t border-slate-100 animate-in slide-in-from-top-4 duration-300">
          <form onSubmit={handleAddComment} className="flex gap-4 mb-8">
            <img 
              src={currentUser.profilePicture} 
              className="w-10 h-10 rounded-xl cursor-pointer hover:opacity-80 transition-opacity" 
              onClick={() => onUserClick(currentUser.id)}
              alt="Your avatar"
            />
            <input 
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add your voice..." 
              className="flex-1 bg-white px-5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 text-sm font-medium transition-all" 
            />
            <button 
              type="submit"
              disabled={!newComment.trim() || isSubmittingComment}
              className="bg-blue-600 text-white px-6 rounded-2xl font-black text-xs hover:bg-blue-700 shadow-md transition-all active:scale-95 disabled:opacity-50"
            >
              {isSubmittingComment ? '...' : 'REPLY'}
            </button>
          </form>

          <div className="space-y-6">
            {comments.map(c => (
              <div key={c.id} className="flex gap-4 group/comment">
                <img 
                  src={c.userAvatar} 
                  className="w-10 h-10 rounded-xl object-cover shrink-0 shadow-sm cursor-pointer hover:scale-110 transition-transform duration-300" 
                  onClick={() => onUserClick(c.userId)}
                  alt={c.username}
                />
                <div className="flex-1">
                  <div className="bg-white p-5 rounded-3xl rounded-tl-none shadow-sm border border-slate-100 group-hover:border-blue-100 transition-colors">
                    <p 
                      className="font-extrabold text-[12px] text-blue-600 mb-1 cursor-pointer hover:underline"
                      onClick={() => onUserClick(c.userId)}
                    >
                      @{c.username}
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed font-medium">{c.content}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-2xl font-black text-slate-900">Share Story</h3>
              <button 
                onClick={() => setShowShareModal(false)}
                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
              >
                <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-8 space-y-8">
              <div className="space-y-3">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Post Link</p>
                <div className="flex gap-2 p-2 bg-slate-50 border border-slate-100 rounded-2xl group">
                  <input 
                    readOnly 
                    value={postUrl} 
                    className="flex-1 bg-transparent border-none focus:outline-none px-2 text-sm text-slate-600 font-medium truncate"
                  />
                  <button 
                    onClick={copyToClipboard}
                    className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all shadow-sm ${
                      copied ? 'bg-emerald-500 text-white' : 'bg-white text-indigo-600 hover:bg-indigo-50 border border-indigo-50'
                    }`}
                  >
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {shareOptions.map((option) => (
                  <a
                    key={option.name}
                    href={option.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-3 p-4 rounded-[1.5rem] bg-slate-50 border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50 transition-all group"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-slate-400 group-hover:text-indigo-600 group-hover:scale-110 transition-all">
                      <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                        {option.icon}
                      </svg>
                    </div>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{option.name}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="p-8 bg-indigo-50/50 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-xs font-bold text-indigo-900 leading-tight">
                Sharing helps the Talksy community grow and connect with new minds.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PostCard;