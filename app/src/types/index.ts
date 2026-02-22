// User Types
export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  avatar: string;
  status: string;
  isOnline: boolean;
  lastSeen: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  status: string;
  isOnline: boolean;
  lastSeen: string;
}

// Message Types
export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: string;
  edited: boolean;
  deleted: boolean;
  reactions: Reaction[];
  replyTo?: string;
}

export interface Reaction {
  userId: string;
  emoji: string;
}

// Group Types
export interface Group {
  id: string;
  name: string;
  description: string;
  avatar: string;
  createdBy: string;
  members: string[];
  createdAt: string;
}

export interface GroupMessage {
  id: string;
  groupId: string;
  senderId: string;
  content: string;
  timestamp: string;
  edited: boolean;
  deleted: boolean;
  mentions: string[];
  reactions: Reaction[];
}

// Call Types
export interface Call {
  id: string;
  callerId: string;
  receiverId: string;
  type: 'video' | 'audio';
  status: 'pending' | 'active' | 'ended' | 'rejected';
  startTime?: string;
  endTime?: string;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
}

// Block/Report Types
export interface BlockedUser {
  blockerId: string;
  blockedId: string;
  blockedAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reportedId: string;
  reason: string;
  timestamp: string;
}

// Room Types
export interface PrivateRoom {
  id: string;
  createdBy: string;
  participants: string[];
  createdAt: string;
}

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  type: 'message' | 'call' | 'group' | 'system';
  title: string;
  content: string;
  timestamp: string;
  read: boolean;
  data?: any;
}

// Auth Types
export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
}

// Chat Types
export interface ChatState {
  activeChat: string | null;
  activeChatType: 'user' | 'group' | null;
  messages: Message[];
  typingUsers: string[];
}

// UI Types
export interface Theme {
  mode: 'light' | 'dark';
}

// Search Types
export interface SearchResult {
  users: User[];
  messages: Message[];
  groups: Group[];
}
