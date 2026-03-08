
export interface User {
  id: string;
  username: string;
  email: string;
  displayName: string;
  bio: string;
  profilePicture: string;
  following: string[]; // array of user IDs
  followers: string[]; // array of user IDs
  createdAt: string;
  token?: string; // Simulated session token
}

export interface Notification {
  id: string;
  recipientId: string;
  senderId: string;
  senderUsername: string;
  senderAvatar: string;
  type: 'like' | 'comment' | 'follow';
  postId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  likes: string[]; // array of user IDs
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  image?: string;
  likes: string[]; // array of user IDs
  commentsCount: number;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
