
import { User, Post, Comment, Notification } from '../types';

const STORAGE_KEYS = {
  USERS: 'talksy_users',
  POSTS: 'talksy_posts',
  COMMENTS: 'talksy_comments',
  NOTIFICATIONS: 'talksy_notifications',
  PASSWORDS: 'talksy_auth_data', // Separate store for simulated secure data
};

const BOT_CONTENT = [
  "Just discovered a new React hook! Development is getting so much smoother. 🚀",
  "Is it just me, or is the weather today perfect for a long walk? ☀️",
  "Can't believe how fast Talksy is growing. Love this community! ✨",
  "Anyone have good book recommendations? Looking for some sci-fi. 📚",
  "Coffee is definitely the primary fuel for 11 PM coding sessions. ☕",
  "Started a new pixel art project. The gradients are looking spicy! 🎨",
  "Minimalist UI design is harder than it looks, but so rewarding. 💎"
];

// Initial dummy data
const DEFAULT_USERS: User[] = [
  {
    id: '1',
    username: 'talksy_official',
    email: 'hello@talksy.io',
    displayName: 'Talksy HQ',
    bio: 'The official home of Talksy. Welcome to the future of social.',
    profilePicture: 'https://picsum.photos/seed/talksy/200',
    following: [],
    followers: [],
    createdAt: new Date().toISOString(),
  },
  {
    id: '2',
    username: 'tech_guru',
    email: 'alex@example.com',
    displayName: 'Alex Rivers',
    bio: 'Coding my way through the multiverse. 🚀',
    profilePicture: 'https://picsum.photos/seed/alex/200',
    following: ['1'],
    followers: [],
    createdAt: new Date().toISOString(),
  }
];

const DEFAULT_PASSWORDS: Record<string, string> = {
  '1': 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', // '123'
  '2': 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', // '123'
};

export const db = {
  getUsers: (): User[] => {
    const data = localStorage.getItem(STORAGE_KEYS.USERS);
    if (!data) {
      // Initialize DB if empty
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(DEFAULT_USERS));
      localStorage.setItem(STORAGE_KEYS.PASSWORDS, JSON.stringify(DEFAULT_PASSWORDS));
      return DEFAULT_USERS;
    }
    return JSON.parse(data);
  },
  saveUsers: (users: User[]) => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  },
  
  getAuthData: (): Record<string, string> => {
    const data = localStorage.getItem(STORAGE_KEYS.PASSWORDS);
    return data ? JSON.parse(data) : DEFAULT_PASSWORDS;
  },
  saveAuthData: (data: Record<string, string>) => {
    localStorage.setItem(STORAGE_KEYS.PASSWORDS, JSON.stringify(data));
  },

  getPosts: (offset = 0, limit = 5): { posts: Post[], hasMore: boolean } => {
    const data = localStorage.getItem(STORAGE_KEYS.POSTS);
    let allPosts: Post[] = data ? JSON.parse(data) : [];
    
    // Ensure we have at least some posts to demonstrate infinite scroll
    if (allPosts.length < 15) {
      const users = db.getUsers();
      const extraPosts: Post[] = Array.from({ length: 20 }).map((_, i) => ({
        id: `dummy-${i}`,
        userId: users[i % users.length].id,
        username: users[i % users.length].username,
        userAvatar: users[i % users.length].profilePicture,
        content: BOT_CONTENT[i % BOT_CONTENT.length] + " (Archive)",
        likes: [],
        commentsCount: Math.floor(Math.random() * 5),
        createdAt: new Date(Date.now() - (i + 1) * 86400000).toISOString(),
      }));
      allPosts = [...allPosts, ...extraPosts];
      db.savePosts(allPosts);
    }

    const paginatedPosts = allPosts.slice(offset, offset + limit);
    return {
      posts: paginatedPosts,
      hasMore: offset + limit < allPosts.length
    };
  },
  savePosts: (posts: Post[]) => {
    localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(posts));
  },
  getComments: (): Comment[] => {
    const data = localStorage.getItem(STORAGE_KEYS.COMMENTS);
    return data ? JSON.parse(data) : [];
  },
  saveComments: (comments: Comment[]) => {
    localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(comments));
  },
  getNotifications: (): Notification[] => {
    const data = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    return data ? JSON.parse(data) : [];
  },
  saveNotifications: (notifications: Notification[]) => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
  },
  
  simulateActivity: (currentUserId: string) => {
    const users = db.getUsers();
    const otherUsers = users.filter(u => u.id !== currentUserId);
    if (otherUsers.length === 0) return;
    const randomUser = otherUsers[Math.floor(Math.random() * otherUsers.length)];
    const randomContent = BOT_CONTENT[Math.floor(Math.random() * BOT_CONTENT.length)];
    db.addPost({
      userId: randomUser.id,
      username: randomUser.username,
      userAvatar: randomUser.profilePicture,
      content: randomContent,
    });
  },

  addNotification: (notification: Omit<Notification, 'id' | 'isRead' | 'createdAt'>) => {
    if (notification.recipientId === notification.senderId) return;
    const newNotification: Notification = {
      ...notification,
      id: Math.random().toString(36).substr(2, 9),
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    const notifications = db.getNotifications();
    db.saveNotifications([newNotification, ...notifications].slice(0, 50));
  },

  markNotificationsAsRead: (userId: string) => {
    const notifications = db.getNotifications();
    const updated = notifications.map(n => n.recipientId === userId ? { ...n, isRead: true } : n);
    db.saveNotifications(updated);
  },

  addPost: (post: Omit<Post, 'id' | 'likes' | 'commentsCount' | 'createdAt'>): Post => {
    const newPost: Post = {
      ...post,
      id: Math.random().toString(36).substr(2, 9),
      likes: [],
      commentsCount: 0,
      createdAt: new Date().toISOString(),
    };
    const data = localStorage.getItem(STORAGE_KEYS.POSTS);
    const posts = data ? JSON.parse(data) : [];
    db.savePosts([newPost, ...posts]);
    return newPost;
  },

  updatePost: (id: string, content: string): Post | null => {
    const data = localStorage.getItem(STORAGE_KEYS.POSTS);
    const posts: Post[] = data ? JSON.parse(data) : [];
    const index = posts.findIndex(p => p.id === id);
    if (index === -1) return null;
    posts[index].content = content;
    db.savePosts(posts);
    return posts[index];
  },

  deletePost: (id: string) => {
    const data = localStorage.getItem(STORAGE_KEYS.POSTS);
    const posts: Post[] = data ? JSON.parse(data) : [];
    const filtered = posts.filter(p => p.id !== id);
    db.savePosts(filtered);
    const comments = db.getComments().filter(c => c.postId !== id);
    db.saveComments(comments);
  },

  toggleLikePost: (postId: string, userId: string) => {
    const data = localStorage.getItem(STORAGE_KEYS.POSTS);
    const posts: Post[] = data ? JSON.parse(data) : [];
    const post = posts.find(p => p.id === postId);
    if (post) {
      const isLiking = !post.likes.includes(userId);
      if (isLiking) {
        post.likes.push(userId);
        const currentUser = db.getUsers().find(u => u.id === userId);
        if (currentUser) {
          db.addNotification({
            recipientId: post.userId,
            senderId: userId,
            senderUsername: currentUser.username,
            senderAvatar: currentUser.profilePicture,
            type: 'like',
            postId: post.id
          });
        }
      } else {
        post.likes = post.likes.filter(id => id !== userId);
      }
      db.savePosts(posts);
    }
  },

  addComment: (comment: Omit<Comment, 'id' | 'likes' | 'createdAt'>): Comment => {
    const newComment: Comment = {
      ...comment,
      id: Math.random().toString(36).substr(2, 9),
      likes: [],
      createdAt: new Date().toISOString(),
    };
    const comments = db.getComments();
    db.saveComments([...comments, newComment]);
    
    const data = localStorage.getItem(STORAGE_KEYS.POSTS);
    const posts: Post[] = data ? JSON.parse(data) : [];
    const post = posts.find(p => p.id === comment.postId);
    if (post) {
      post.commentsCount += 1;
      db.savePosts(posts);
      db.addNotification({
        recipientId: post.userId,
        senderId: comment.userId,
        senderUsername: comment.username,
        senderAvatar: comment.userAvatar,
        type: 'comment',
        postId: post.id
      });
    }
    return newComment;
  },

  toggleFollow: (currentUserId: string, targetUserId: string) => {
    const users = db.getUsers();
    const currentUser = users.find(u => u.id === currentUserId);
    const targetUser = users.find(u => u.id === targetUserId);
    if (currentUser && targetUser) {
      const isFollowing = currentUser.following.includes(targetUserId);
      if (isFollowing) {
        currentUser.following = currentUser.following.filter(id => id !== targetUserId);
        targetUser.followers = targetUser.followers.filter(id => id !== currentUserId);
      } else {
        currentUser.following.push(targetUserId);
        targetUser.followers.push(currentUserId);
        db.addNotification({
          recipientId: targetUserId,
          senderId: currentUserId,
          senderUsername: currentUser.username,
          senderAvatar: currentUser.profilePicture,
          type: 'follow'
        });
      }
      db.saveUsers(users);
      return currentUser;
    }
    return null;
  },

  updateUserGlobalInfo: (userId: string, displayName: string, profilePicture: string) => {
    const data = localStorage.getItem(STORAGE_KEYS.POSTS);
    const posts: Post[] = data ? JSON.parse(data) : [];
    const updatedPosts = posts.map(p => {
      if (p.userId === userId) {
        return { ...p, username: displayName, userAvatar: profilePicture };
      }
      return p;
    });
    db.savePosts(updatedPosts);

    const comments = db.getComments();
    const updatedComments = comments.map(c => {
      if (c.userId === userId) {
        return { ...c, userAvatar: profilePicture };
      }
      return c;
    });
    db.saveComments(updatedComments);
  }
};
