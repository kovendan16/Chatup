import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { User, UserProfile } from '@/types';
import { userStorage, blockedUserStorage, reportStorage } from '@/utils/localStorage';

interface UserState {
  users: UserProfile[];
  blockedUsers: string[];
  onlineUsers: string[];
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  users: [],
  blockedUsers: [],
  onlineUsers: [],
  loading: false,
  error: null,
};

// Async thunks
export const fetchUsers = createAsyncThunk(
  'user/fetchUsers',
  async (_, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    const currentUserId = state.auth.user?.id;
    
    const allUsers = userStorage.getAll();
    // Filter out current user and map to profile
    return allUsers
      .filter(u => u.id !== currentUserId)
      .map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        avatar: u.avatar,
        status: u.status,
        isOnline: u.isOnline,
        lastSeen: u.lastSeen,
      }));
  }
);

export const fetchBlockedUsers = createAsyncThunk(
  'user/fetchBlockedUsers',
  async (_, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) return [];
    
    const blocked = blockedUserStorage.getBlockedByUser(state.auth.user.id);
    return blocked.map(b => b.blockedId);
  }
);

export const blockUser = createAsyncThunk(
  'user/blockUser',
  async (userId: string, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    blockedUserStorage.block(state.auth.user.id, userId);
    return userId;
  }
);

export const unblockUser = createAsyncThunk(
  'user/unblockUser',
  async (userId: string, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    blockedUserStorage.unblock(state.auth.user.id, userId);
    return userId;
  }
);

export const reportUser = createAsyncThunk(
  'user/reportUser',
  async ({ userId, reason }: { userId: string; reason: string }, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    const report = reportStorage.create(state.auth.user.id, userId, reason);
    return report;
  }
);

export const searchUsers = createAsyncThunk(
  'user/searchUsers',
  async (query: string, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    const currentUserId = state.auth.user?.id;
    
    const allUsers = userStorage.getAll();
    const lowerQuery = query.toLowerCase();
    
    return allUsers
      .filter(u => 
        u.id !== currentUserId &&
        (u.name.toLowerCase().includes(lowerQuery) ||
         u.email.toLowerCase().includes(lowerQuery))
      )
      .map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        avatar: u.avatar,
        status: u.status,
        isOnline: u.isOnline,
        lastSeen: u.lastSeen,
      }));
  }
);

// Slice
const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setOnlineUsers: (state, action: PayloadAction<string[]>) => {
      state.onlineUsers = action.payload;
    },
    updateUserOnlineStatus: (state, action: PayloadAction<{ userId: string; isOnline: boolean }>) => {
      const user = state.users.find(u => u.id === action.payload.userId);
      if (user) {
        user.isOnline = action.payload.isOnline;
      }
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Users
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch users';
      })
      // Fetch Blocked Users
      .addCase(fetchBlockedUsers.fulfilled, (state, action) => {
        state.blockedUsers = action.payload;
      })
      // Block User
      .addCase(blockUser.fulfilled, (state, action) => {
        state.blockedUsers.push(action.payload);
      })
      // Unblock User
      .addCase(unblockUser.fulfilled, (state, action) => {
        state.blockedUsers = state.blockedUsers.filter(id => id !== action.payload);
      })
      // Search Users
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.users = action.payload;
      });
  },
});

export const { setOnlineUsers, updateUserOnlineStatus, clearError } = userSlice.actions;
export default userSlice.reducer;
