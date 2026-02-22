import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { User, AuthState } from '@/types';
import { userStorage, authStorage } from '@/utils/localStorage';

// Initial state
const initialState: AuthState & { loading: boolean; error: string | null } = {
  isAuthenticated: false,
  user: authStorage.getUser(),
  token: null,
  loading: false,
  error: null,
};

// Check if user is already logged in
if (initialState.user) {
  initialState.isAuthenticated = true;
  userStorage.setOnlineStatus(initialState.user.id, true);
}

// Async thunks
export const register = createAsyncThunk(
  'auth/register',
  async ({ name, email, password }: { name: string; email: string; password: string }, { rejectWithValue }) => {
    try {
      const user = userStorage.create({
        name,
        email,
        password,
        avatar: '',
        status: 'Hey there! I am using Text Me Up.',
      });
      
      authStorage.setUser(user);
      return user;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const login = createAsyncThunk(
  'auth/login',
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const user = userStorage.getByEmail(email);
      
      if (!user) {
        return rejectWithValue('User not found');
      }
      
      if (user.password !== password) {
        return rejectWithValue('Invalid password');
      }
      
      authStorage.setUser(user);
      userStorage.setOnlineStatus(user.id, true);
      return user;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async (_, { getState }) => {
    const state = getState() as { auth: AuthState };
    if (state.auth.user) {
      userStorage.setOnlineStatus(state.auth.user.id, false);
    }
    authStorage.logout();
  }
);

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (updates: Partial<User>, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      if (!state.auth.user) throw new Error('Not authenticated');
      
      const updatedUser = userStorage.update(state.auth.user.id, updates);
      if (updatedUser) {
        authStorage.setUser(updatedUser);
        return updatedUser;
      }
      throw new Error('Failed to update profile');
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteAccount = createAsyncThunk(
  'auth/deleteAccount',
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      if (!state.auth.user) throw new Error('Not authenticated');
      
      userStorage.delete(state.auth.user.id);
      authStorage.logout();
      return true;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

// Slice
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload;
      state.isAuthenticated = !!action.payload;
    },
    updateUserStatus: (state, action: PayloadAction<string>) => {
      if (state.user) {
        state.user.status = action.payload;
      }
    },
    updateUserAvatar: (state, action: PayloadAction<string>) => {
      if (state.user) {
        state.user.avatar = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Register
      .addCase(register.pending, (state) => {
        state.loading = true;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload;
        state.token = action.payload.id;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Login
      .addCase(login.pending, (state) => {
        state.loading = true;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload;
        state.token = action.payload.id;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
      })
      // Update Profile
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      // Delete Account
      .addCase(deleteAccount.fulfilled, (state) => {
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
      });
  },
});

export const { setUser, updateUserStatus, updateUserAvatar } = authSlice.actions;
export default authSlice.reducer;
