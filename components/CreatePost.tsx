import React, { useState, useRef } from 'react';
import { User } from '../types';
import { db } from '../services/mockDb';
import { geminiService } from '../services/geminiService';

interface CreatePostProps {
  currentUser: User;
  onPostCreated: () => void;
}

const CreatePost: React.FC<CreatePostProps> = ({ currentUser, onPostCreated }) => {
  const [content, setContent] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isEditingImage, setIsEditingImage] = useState(false);
  const [imagePrompt, setImagePrompt] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAiEdit = async () => {
    if (!image || !imagePrompt.trim()) return;
    
    setIsLoading(true);
    const editedImage = await geminiService.editImage(image, imagePrompt);
    if (editedImage) {
      setImage(editedImage);
      setImagePrompt('');
      setIsEditingImage(false);
    } else {
      alert("Failed to edit image. Try a different prompt.");
    }
    setIsLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !image) return;

    setIsLoading(true);
    // Simulate API delay
    setTimeout(() => {
      db.addPost({
        userId: currentUser.id,
        username: currentUser.username,
        userAvatar: currentUser.profilePicture,
        content: content.trim(),
        image: image || undefined,
      });
      setContent('');
      setImage(null);
      setIsLoading(false);
      onPostCreated();
    }, 400);
  };

  return (
    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-blue-900/5 transition-all hover:shadow-2xl">
      <form onSubmit={handleSubmit} className="flex gap-4">
        <img src={currentUser.profilePicture} className="w-12 h-12 rounded-2xl object-cover shrink-0 shadow-md ring-2 ring-white" alt="Avatar" />
        <div className="flex-1 space-y-3">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's happening?"
            className="w-full bg-slate-50 border border-slate-200 focus:border-blue-300 focus:ring-4 focus:ring-blue-100 text-slate-800 text-lg resize-none placeholder:text-slate-400 p-3 rounded-2xl transition-all min-h-[100px]"
            rows={2}
          />
          
          {image && (
            <div className="relative group rounded-2xl overflow-hidden border border-slate-100 shadow-lg">
              <img src={image} alt="Upload" className="w-full h-auto max-h-96 object-cover" />
              <button 
                type="button"
                onClick={() => setImage(null)}
                className="absolute top-3 right-3 p-2 bg-white/80 text-slate-600 rounded-full hover:bg-rose-500 hover:text-white transition-all backdrop-blur-md"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
              
              <button 
                type="button"
                onClick={() => setIsEditingImage(!isEditingImage)}
                className="absolute bottom-3 left-3 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-black rounded-xl shadow-xl hover:bg-blue-700 transition-all backdrop-blur-md uppercase tracking-widest"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                AI Magic
              </button>
            </div>
          )}

          {isEditingImage && (
            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 animate-in slide-in-from-top-2">
              <label className="block text-[10px] font-black text-blue-600 uppercase tracking-widest mb-2">AI Enhancement Instructions</label>
              <div className="flex gap-2">
                <input 
                  type="text"
                  value={imagePrompt}
                  onChange={(e) => setImagePrompt(e.target.value)}
                  placeholder="e.g., 'Make it look cinematic'..."
                  className="flex-1 px-4 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 text-slate-800"
                />
                <button 
                  type="button"
                  onClick={handleAiEdit}
                  disabled={isLoading || !imagePrompt.trim()}
                  className="bg-blue-600 text-white px-5 rounded-xl text-sm font-bold disabled:opacity-50 hover:bg-blue-700 transition-all"
                >
                  Apply
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-50">
            <div className="flex gap-1 text-slate-400">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="image/*"
              />
              <button 
                type="button" 
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition-all"
                title="Add Image"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </button>
            </div>
            <button
              type="submit"
              disabled={(!content.trim() && !image) || isLoading}
              className="sparkle-button bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-black py-2.5 px-8 rounded-xl transition-all text-sm shadow-xl shadow-blue-100 active:scale-95 uppercase tracking-widest"
            >
              {isLoading ? 'Sending...' : 'Publish'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;