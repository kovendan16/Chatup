import type { User, Message, Group, GroupMessage, BlockedUser, Report, PrivateRoom, Notification } from '@/types';

// Storage Keys
const STORAGE_KEYS = {
  USERS: 'tmu_users',
  MESSAGES: 'tmu_messages',
  GROUPS: 'tmu_groups',
  GROUP_MESSAGES: 'tmu_group_messages',
  BLOCKED_USERS: 'tmu_blocked_users',
  REPORTS: 'tmu_reports',
  PRIVATE_ROOMS: 'tmu_private_rooms',
  NOTIFICATIONS: 'tmu_notifications',
  AUTH_USER: 'tmu_auth_user',
  CALLS: 'tmu_calls',
  THEME: 'tmu_theme',
};

// Generic CRUD Operations
const getItems = <T>(key: string): T[] => {
  const items = localStorage.getItem(key);
  return items ? JSON.parse(items) : [];
};

const setItems = <T>(key: string, items: T[]): void => {
  localStorage.setItem(key, JSON.stringify(items));
};

const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// ==================== USER CRUD ====================
export const userStorage = {
  getAll: (): User[] => getItems<User>(STORAGE_KEYS.USERS),

  getById: (id: string): User | undefined => {
    const users = getItems<User>(STORAGE_KEYS.USERS);
    return users.find(u => u.id === id);
  },

  getByEmail: (email: string): User | undefined => {
    const users = getItems<User>(STORAGE_KEYS.USERS);
    return users.find(u => u.email.toLowerCase() === email.toLowerCase());
  },

  create: (userData: Omit<User, 'id' | 'createdAt' | 'isOnline' | 'lastSeen'>): User => {
    const users = getItems<User>(STORAGE_KEYS.USERS);
    
    // Check for duplicate email
    if (users.some(u => u.email.toLowerCase() === userData.email.toLowerCase())) {
      throw new Error('Email already exists');
    }

    const newUser: User = {
      ...userData,
      id: generateId(),
      createdAt: new Date().toISOString(),
      isOnline: true,
      lastSeen: new Date().toISOString(),
    };

    users.push(newUser);
    setItems(STORAGE_KEYS.USERS, users);
    return newUser;
  },

  update: (id: string, updates: Partial<User>): User | null => {
    const users = getItems<User>(STORAGE_KEYS.USERS);
    const index = users.findIndex(u => u.id === id);
    
    if (index === -1) return null;

    users[index] = { ...users[index], ...updates };
    setItems(STORAGE_KEYS.USERS, users);
    return users[index];
  },

  delete: (id: string): boolean => {
    const users = getItems<User>(STORAGE_KEYS.USERS);
    const filtered = users.filter(u => u.id !== id);
    
    if (filtered.length === users.length) return false;
    
    setItems(STORAGE_KEYS.USERS, filtered);
    
    // Clean up related data
    messageStorage.deleteByUser(id);
    groupStorage.removeUserFromAllGroups(id);
    blockedUserStorage.unblockAllByUser(id);
    
    return true;
  },

  setOnlineStatus: (id: string, isOnline: boolean): void => {
    const users = getItems<User>(STORAGE_KEYS.USERS);
    const index = users.findIndex(u => u.id === id);
    
    if (index !== -1) {
      users[index].isOnline = isOnline;
      users[index].lastSeen = new Date().toISOString();
      setItems(STORAGE_KEYS.USERS, users);
    }
  },
};

// ==================== MESSAGE CRUD ====================
export const messageStorage = {
  getAll: (): Message[] => getItems<Message>(STORAGE_KEYS.MESSAGES),

  getById: (id: string): Message | undefined => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    return messages.find(m => m.id === id);
  },

  getBetweenUsers: (userId1: string, userId2: string): Message[] => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    return messages
      .filter(m => 
        (m.senderId === userId1 && m.receiverId === userId2) ||
        (m.senderId === userId2 && m.receiverId === userId1)
      )
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  },

  getByUser: (userId: string): Message[] => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    return messages.filter(m => m.senderId === userId || m.receiverId === userId);
  },

  create: (messageData: Omit<Message, 'id' | 'timestamp' | 'edited' | 'deleted' | 'reactions'>): Message => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    
    const newMessage: Message = {
      ...messageData,
      id: generateId(),
      timestamp: new Date().toISOString(),
      edited: false,
      deleted: false,
      reactions: [],
    };

    messages.push(newMessage);
    setItems(STORAGE_KEYS.MESSAGES, messages);
    return newMessage;
  },

  update: (id: string, content: string): Message | null => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    const index = messages.findIndex(m => m.id === id);
    
    if (index === -1) return null;

    messages[index].content = content;
    messages[index].edited = true;
    setItems(STORAGE_KEYS.MESSAGES, messages);
    return messages[index];
  },

  delete: (id: string): boolean => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    const index = messages.findIndex(m => m.id === id);
    
    if (index === -1) return false;

    messages[index].deleted = true;
    messages[index].content = '';
    setItems(STORAGE_KEYS.MESSAGES, messages);
    return true;
  },

  addReaction: (messageId: string, userId: string, emoji: string): void => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    const index = messages.findIndex(m => m.id === messageId);
    
    if (index !== -1) {
      const reactions = messages[index].reactions || [];
      const existingIndex = reactions.findIndex(r => r.userId === userId);
      
      if (existingIndex !== -1) {
        reactions[existingIndex].emoji = emoji;
      } else {
        reactions.push({ userId, emoji });
      }
      
      messages[index].reactions = reactions;
      setItems(STORAGE_KEYS.MESSAGES, messages);
    }
  },

  removeReaction: (messageId: string, userId: string): void => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    const index = messages.findIndex(m => m.id === messageId);
    
    if (index !== -1) {
      messages[index].reactions = (messages[index].reactions || []).filter(r => r.userId !== userId);
      setItems(STORAGE_KEYS.MESSAGES, messages);
    }
  },

  deleteByUser: (userId: string): void => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    const filtered = messages.filter(m => m.senderId !== userId && m.receiverId !== userId);
    setItems(STORAGE_KEYS.MESSAGES, filtered);
  },

  search: (query: string, userId?: string): Message[] => {
    const messages = getItems<Message>(STORAGE_KEYS.MESSAGES);
    const lowerQuery = query.toLowerCase();
    
    return messages.filter(m => 
      m.content.toLowerCase().includes(lowerQuery) &&
      !m.deleted &&
      (!userId || m.senderId === userId || m.receiverId === userId)
    );
  },
};

// ==================== GROUP CRUD ====================
export const groupStorage = {
  getAll: (): Group[] => getItems<Group>(STORAGE_KEYS.GROUPS),

  getById: (id: string): Group | undefined => {
    const groups = getItems<Group>(STORAGE_KEYS.GROUPS);
    return groups.find(g => g.id === id);
  },

  getByUser: (userId: string): Group[] => {
    const groups = getItems<Group>(STORAGE_KEYS.GROUPS);
    return groups.filter(g => g.members.includes(userId));
  },

  create: (groupData: Omit<Group, 'id' | 'createdAt'>): Group => {
    const groups = getItems<Group>(STORAGE_KEYS.GROUPS);
    
    const newGroup: Group = {
      ...groupData,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };

    groups.push(newGroup);
    setItems(STORAGE_KEYS.GROUPS, groups);
    return newGroup;
  },

  update: (id: string, updates: Partial<Group>): Group | null => {
    const groups = getItems<Group>(STORAGE_KEYS.GROUPS);
    const index = groups.findIndex(g => g.id === id);
    
    if (index === -1) return null;

    groups[index] = { ...groups[index], ...updates };
    setItems(STORAGE_KEYS.GROUPS, groups);
    return groups[index];
  },

  delete: (id: string): boolean => {
    const groups = getItems<Group>(STORAGE_KEYS.GROUPS);
    const filtered = groups.filter(g => g.id !== id);
    
    if (filtered.length === groups.length) return false;
    
    setItems(STORAGE_KEYS.GROUPS, filtered);
    
    // Delete group messages
    const groupMessages = getItems<GroupMessage>(STORAGE_KEYS.GROUP_MESSAGES);
    const filteredMessages = groupMessages.filter(m => m.groupId !== id);
    setItems(STORAGE_KEYS.GROUP_MESSAGES, filteredMessages);
    
    return true;
  },

  addMember: (groupId: string, userId: string): boolean => {
    const groups = getItems<Group>(STORAGE_KEYS.GROUPS);
    const index = groups.findIndex(g => g.id === groupId);
    
    if (index === -1) return false;
    if (groups[index].members.includes(userId)) return false;

    groups[index].members.push(userId);
    setItems(STORAGE_KEYS.GROUPS, groups);
    return true;
  },

  removeMember: (groupId: string, userId: string): boolean => {
    const groups = getItems<Group>(STORAGE_KEYS.GROUPS);
    const index = groups.findIndex(g => g.id === groupId);
    
    if (index === -1) return false;

    groups[index].members = groups[index].members.filter(id => id !== userId);
    setItems(STORAGE_KEYS.GROUPS, groups);
    return true;
  },

  removeUserFromAllGroups: (userId: string): void => {
    const groups = getItems<Group>(STORAGE_KEYS.GROUPS);
    groups.forEach(g => {
      g.members = g.members.filter(id => id !== userId);
    });
    setItems(STORAGE_KEYS.GROUPS, groups);
  },
};

// ==================== GROUP MESSAGE CRUD ====================
export const groupMessageStorage = {
  getByGroup: (groupId: string): GroupMessage[] => {
    const messages = getItems<GroupMessage>(STORAGE_KEYS.GROUP_MESSAGES);
    return messages
      .filter(m => m.groupId === groupId)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  },

  create: (messageData: Omit<GroupMessage, 'id' | 'timestamp' | 'edited' | 'deleted' | 'reactions'>): GroupMessage => {
    const messages = getItems<GroupMessage>(STORAGE_KEYS.GROUP_MESSAGES);
    
    const newMessage: GroupMessage = {
      ...messageData,
      id: generateId(),
      timestamp: new Date().toISOString(),
      edited: false,
      deleted: false,
      reactions: [],
    };

    messages.push(newMessage);
    setItems(STORAGE_KEYS.GROUP_MESSAGES, messages);
    return newMessage;
  },

  update: (id: string, content: string): GroupMessage | null => {
    const messages = getItems<GroupMessage>(STORAGE_KEYS.GROUP_MESSAGES);
    const index = messages.findIndex(m => m.id === id);
    
    if (index === -1) return null;

    messages[index].content = content;
    messages[index].edited = true;
    setItems(STORAGE_KEYS.GROUP_MESSAGES, messages);
    return messages[index];
  },

  delete: (id: string): boolean => {
    const messages = getItems<GroupMessage>(STORAGE_KEYS.GROUP_MESSAGES);
    const index = messages.findIndex(m => m.id === id);
    
    if (index === -1) return false;

    messages[index].deleted = true;
    messages[index].content = '';
    setItems(STORAGE_KEYS.GROUP_MESSAGES, messages);
    return true;
  },
};

// ==================== BLOCKED USER CRUD ====================
export const blockedUserStorage = {
  getAll: (): BlockedUser[] => getItems<BlockedUser>(STORAGE_KEYS.BLOCKED_USERS),

  isBlocked: (blockerId: string, blockedId: string): boolean => {
    const blocked = getItems<BlockedUser>(STORAGE_KEYS.BLOCKED_USERS);
    return blocked.some(b => b.blockerId === blockerId && b.blockedId === blockedId);
  },

  getBlockedByUser: (blockerId: string): BlockedUser[] => {
    const blocked = getItems<BlockedUser>(STORAGE_KEYS.BLOCKED_USERS);
    return blocked.filter(b => b.blockerId === blockerId);
  },

  block: (blockerId: string, blockedId: string): void => {
    const blocked = getItems<BlockedUser>(STORAGE_KEYS.BLOCKED_USERS);
    
    if (!blocked.some(b => b.blockerId === blockerId && b.blockedId === blockedId)) {
      blocked.push({
        blockerId,
        blockedId,
        blockedAt: new Date().toISOString(),
      });
      setItems(STORAGE_KEYS.BLOCKED_USERS, blocked);
    }
  },

  unblock: (blockerId: string, blockedId: string): void => {
    const blocked = getItems<BlockedUser>(STORAGE_KEYS.BLOCKED_USERS);
    const filtered = blocked.filter(b => !(b.blockerId === blockerId && b.blockedId === blockedId));
    setItems(STORAGE_KEYS.BLOCKED_USERS, filtered);
  },

  unblockAllByUser: (userId: string): void => {
    const blocked = getItems<BlockedUser>(STORAGE_KEYS.BLOCKED_USERS);
    const filtered = blocked.filter(b => b.blockerId !== userId && b.blockedId !== userId);
    setItems(STORAGE_KEYS.BLOCKED_USERS, filtered);
  },
};

// ==================== REPORT CRUD ====================
export const reportStorage = {
  getAll: (): Report[] => getItems<Report>(STORAGE_KEYS.REPORTS),

  create: (reporterId: string, reportedId: string, reason: string): Report => {
    const reports = getItems<Report>(STORAGE_KEYS.REPORTS);
    
    const newReport: Report = {
      id: generateId(),
      reporterId,
      reportedId,
      reason,
      timestamp: new Date().toISOString(),
    };

    reports.push(newReport);
    setItems(STORAGE_KEYS.REPORTS, reports);
    return newReport;
  },
};

// ==================== PRIVATE ROOM CRUD ====================
export const privateRoomStorage = {
  getAll: (): PrivateRoom[] => getItems<PrivateRoom>(STORAGE_KEYS.PRIVATE_ROOMS),

  getById: (id: string): PrivateRoom | undefined => {
    const rooms = getItems<PrivateRoom>(STORAGE_KEYS.PRIVATE_ROOMS);
    return rooms.find(r => r.id === id);
  },

  create: (createdBy: string): PrivateRoom => {
    const rooms = getItems<PrivateRoom>(STORAGE_KEYS.PRIVATE_ROOMS);
    
    const newRoom: PrivateRoom = {
      id: generateId(),
      createdBy,
      participants: [createdBy],
      createdAt: new Date().toISOString(),
    };

    rooms.push(newRoom);
    setItems(STORAGE_KEYS.PRIVATE_ROOMS, rooms);
    return newRoom;
  },

  join: (roomId: string, userId: string): boolean => {
    const rooms = getItems<PrivateRoom>(STORAGE_KEYS.PRIVATE_ROOMS);
    const index = rooms.findIndex(r => r.id === roomId);
    
    if (index === -1) return false;
    if (rooms[index].participants.includes(userId)) return true;

    rooms[index].participants.push(userId);
    setItems(STORAGE_KEYS.PRIVATE_ROOMS, rooms);
    return true;
  },

  leave: (roomId: string, userId: string): void => {
    const rooms = getItems<PrivateRoom>(STORAGE_KEYS.PRIVATE_ROOMS);
    const index = rooms.findIndex(r => r.id === roomId);
    
    if (index !== -1) {
      rooms[index].participants = rooms[index].participants.filter(id => id !== userId);
      
      // Delete room if empty
      if (rooms[index].participants.length === 0) {
        rooms.splice(index, 1);
      }
      
      setItems(STORAGE_KEYS.PRIVATE_ROOMS, rooms);
    }
  },
};

// ==================== NOTIFICATION CRUD ====================
export const notificationStorage = {
  getByUser: (userId: string): Notification[] => {
    const notifications = getItems<Notification>(STORAGE_KEYS.NOTIFICATIONS);
    return notifications
      .filter(n => n.userId === userId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  getUnreadCount: (userId: string): number => {
    const notifications = getItems<Notification>(STORAGE_KEYS.NOTIFICATIONS);
    return notifications.filter(n => n.userId === userId && !n.read).length;
  },

  create: (notificationData: Omit<Notification, 'id' | 'timestamp' | 'read'>): Notification => {
    const notifications = getItems<Notification>(STORAGE_KEYS.NOTIFICATIONS);
    
    const newNotification: Notification = {
      ...notificationData,
      id: generateId(),
      timestamp: new Date().toISOString(),
      read: false,
    };

    notifications.push(newNotification);
    setItems(STORAGE_KEYS.NOTIFICATIONS, notifications);
    return newNotification;
  },

  markAsRead: (id: string): void => {
    const notifications = getItems<Notification>(STORAGE_KEYS.NOTIFICATIONS);
    const index = notifications.findIndex(n => n.id === id);
    
    if (index !== -1) {
      notifications[index].read = true;
      setItems(STORAGE_KEYS.NOTIFICATIONS, notifications);
    }
  },

  markAllAsRead: (userId: string): void => {
    const notifications = getItems<Notification>(STORAGE_KEYS.NOTIFICATIONS);
    notifications.forEach(n => {
      if (n.userId === userId) n.read = true;
    });
    setItems(STORAGE_KEYS.NOTIFICATIONS, notifications);
  },

  delete: (id: string): void => {
    const notifications = getItems<Notification>(STORAGE_KEYS.NOTIFICATIONS);
    const filtered = notifications.filter(n => n.id !== id);
    setItems(STORAGE_KEYS.NOTIFICATIONS, filtered);
  },
};

// ==================== AUTH ====================
export const authStorage = {
  getUser: (): User | null => {
    const user = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
    return user ? JSON.parse(user) : null;
  },

  setUser: (user: User | null): void => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    }
  },

  logout: (): void => {
    const user = authStorage.getUser();
    if (user) {
      userStorage.setOnlineStatus(user.id, false);
    }
    localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
  },
};

// ==================== THEME ====================
export const themeStorage = {
  get: (): 'light' | 'dark' => {
    const theme = localStorage.getItem(STORAGE_KEYS.THEME);
    return (theme as 'light' | 'dark') || 'dark';
  },

  set: (theme: 'light' | 'dark'): void => {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  },
};

// ==================== SEARCH ====================
export const searchStorage = {
  searchUsers: (query: string): User[] => {
    const users = getItems<User>(STORAGE_KEYS.USERS);
    const lowerQuery = query.toLowerCase();
    return users.filter(u => 
      u.name.toLowerCase().includes(lowerQuery) ||
      u.email.toLowerCase().includes(lowerQuery)
    );
  },

  searchMessages: (query: string, userId: string): Message[] => {
    return messageStorage.search(query, userId);
  },

  searchGroups: (query: string): Group[] => {
    const groups = getItems<Group>(STORAGE_KEYS.GROUPS);
    const lowerQuery = query.toLowerCase();
    return groups.filter(g => 
      g.name.toLowerCase().includes(lowerQuery) ||
      g.description.toLowerCase().includes(lowerQuery)
    );
  },
};

export default STORAGE_KEYS;
