
import React, { useState } from 'react';
import { User } from '../types';
import { db } from '../services/mockDb';
import { hashPassword, generateMockToken, validateEmail } from '../services/authUtils';

interface AuthProps {
  onLogin: (user: User) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (!username || !password || (!isLogin && !email)) {
        throw new Error('Please fill in all required fields');
      }

      if (!isLogin && !validateEmail(email)) {
        throw new Error('Please enter a valid email address');
      }

      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      const users = db.getUsers();
      const authData = db.getAuthData();
      const hashed = await hashPassword(password);

      if (isLogin) {
        const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
        if (user && authData[user.id] === hashed) {
          const userWithToken = { ...user, token: generateMockToken(user.id) };
          onLogin(userWithToken);
        } else {
          throw new Error('Invalid username or password');
        }
      } else {
        if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
          throw new Error('Username already taken');
        }
        if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
          throw new Error('Email already registered');
        }

        const newId = Math.random().toString(36).substr(2, 9);
        const newUser: User = {
          id: newId,
          username,
          email,
          displayName: displayName || username,
          bio: "Hey there! I'm new to Talksy.",
          profilePicture: `https://picsum.photos/seed/${username}/200`,
          following: [],
          followers: [],
          createdAt: new Date().toISOString(),
          token: generateMockToken(newId),
        };

        // Save Auth Info
        db.saveAuthData({ ...authData, [newId]: hashed });
        // Save User Info
        db.saveUsers([...users, newUser]);
        
        onLogin(newUser);
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-indigo-50 px-4">
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md border border-slate-100 animate-in fade-in zoom-in duration-300">
        <div className="text-center mb-8">
          <div className="bg-indigo-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-100">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.827-1.213L3 21l1.33-3.97A9.863 9.863 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
             </svg>
          </div>
          <h1 className="text-3xl font-black text-slate-900 mb-2">Welcome to Talksy</h1>
          <p className="text-slate-500 font-medium">
            {isLogin ? 'Login to continue your journey' : 'Start sharing your world today'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Display Name</label>
                <input 
                  type="text" 
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-900 bg-slate-50/50"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Email Address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-900 bg-slate-50/50"
                  placeholder="john@example.com"
                  required
                />
              </div>
            </>
          )}
          
          <div>
            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Username</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-900 bg-slate-50/50"
              placeholder="johndoe"
              required
            />
          </div>
          
          <div>
            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-900 bg-slate-50/50"
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-100 text-rose-600 px-4 py-3 rounded-xl text-sm font-medium animate-shake">
              {error}
            </div>
          )}

          <button 
            type="submit"
            disabled={isLoading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-black py-4 rounded-2xl transition-all shadow-lg shadow-indigo-100 mt-2 flex items-center justify-center gap-2"
          >
            {isLoading ? (
               <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (isLogin ? 'Login' : 'Create Account')}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-slate-500 text-sm font-medium">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button 
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="ml-2 text-indigo-600 font-black hover:underline"
            >
              {isLogin ? 'Sign Up' : 'Log In'}
            </button>
          </p>
        </div>

        <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col items-center gap-2">
            <span className="text-[10px] uppercase tracking-widest text-slate-400 font-black mb-1">Demo Access</span>
            <div className="flex gap-2">
              <span className="text-[10px] font-bold bg-slate-100 px-2 py-1 rounded text-slate-600">user: tech_guru</span>
              <span className="text-[10px] font-bold bg-slate-100 px-2 py-1 rounded text-slate-600">pass: 123</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
