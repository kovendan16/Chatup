import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { Message, User } from '@/types';
import { messageStorage, blockedUserStorage, notificationStorage } from '@/utils/localStorage';

interface ChatState {
  messages: Message[];
  activeChat: string | null;
  activeChatType: 'user' | 'group' | null;
  typingUsers: string[];
  searchResults: Message[];
  loading: boolean;
  error: string | null;
}

const initialState: ChatState = {
  messages: [],
  activeChat: null,
  activeChatType: null,
  typingUsers: [],
  searchResults: [],
  loading: false,
  error: null,
};

// Async thunks
export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async (userId: string, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    const messages = messageStorage.getBetweenUsers(state.auth.user.id, userId);
    return messages;
  }
);

export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ receiverId, content, replyTo }: { receiverId: string; content: string; replyTo?: string }, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    // Check if user is blocked
    const isBlocked = blockedUserStorage.isBlocked(receiverId, state.auth.user.id) ||
                      blockedUserStorage.isBlocked(state.auth.user.id, receiverId);
    
    if (isBlocked) {
      throw new Error('Cannot send message to this user');
    }
    
    const message = messageStorage.create({
      senderId: state.auth.user.id,
      receiverId,
      content,
      replyTo,
    });
    
    // Create notification for receiver
    notificationStorage.create({
      userId: receiverId,
      type: 'message',
      title: 'New Message',
      content: `${state.auth.user.name} sent you a message`,
      data: { messageId: message.id, senderId: state.auth.user.id },
    });
    
    return message;
  }
);

export const editMessage = createAsyncThunk(
  'chat/editMessage',
  async ({ messageId, content }: { messageId: string; content: string }) => {
    const message = messageStorage.update(messageId, content);
    if (!message) throw new Error('Message not found');
    return message;
  }
);

export const deleteMessage = createAsyncThunk(
  'chat/deleteMessage',
  async (messageId: string) => {
    const success = messageStorage.delete(messageId);
    if (!success) throw new Error('Failed to delete message');
    return messageId;
  }
);

export const addReaction = createAsyncThunk(
  'chat/addReaction',
  async ({ messageId, emoji }: { messageId: string; emoji: string }, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    messageStorage.addReaction(messageId, state.auth.user.id, emoji);
    return { messageId, userId: state.auth.user.id, emoji };
  }
);

export const removeReaction = createAsyncThunk(
  'chat/removeReaction',
  async (messageId: string, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    messageStorage.removeReaction(messageId, state.auth.user.id);
    return { messageId, userId: state.auth.user.id };
  }
);

export const searchMessages = createAsyncThunk(
  'chat/searchMessages',
  async (query: string, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) return [];
    
    return messageStorage.search(query, state.auth.user.id);
  }
);

export const simulateTyping = createAsyncThunk(
  'chat/simulateTyping',
  async (userId: string, { dispatch }) => {
    dispatch(setTypingUser(userId));
    
    // Remove typing indicator after 3 seconds
    setTimeout(() => {
      dispatch(removeTypingUser(userId));
    }, 3000);
  }
);

// Slice
const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveChat: (state, action: PayloadAction<{ userId: string | null; type: 'user' | 'group' | null }>) => {
      state.activeChat = action.payload.userId;
      state.activeChatType = action.payload.type;
      state.messages = [];
    },
    setTypingUser: (state, action: PayloadAction<string>) => {
      if (!state.typingUsers.includes(action.payload)) {
        state.typingUsers.push(action.payload);
      }
    },
    removeTypingUser: (state, action: PayloadAction<string>) => {
      state.typingUsers = state.typingUsers.filter(id => id !== action.payload);
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      state.messages.push(action.payload);
    },
    clearSearchResults: (state) => {
      state.searchResults = [];
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Messages
      .addCase(fetchMessages.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.loading = false;
        state.messages = action.payload;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch messages';
      })
      // Send Message
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.messages.push(action.payload);
      })
      // Edit Message
      .addCase(editMessage.fulfilled, (state, action) => {
        const index = state.messages.findIndex(m => m.id === action.payload.id);
        if (index !== -1) {
          state.messages[index] = action.payload;
        }
      })
      // Delete Message
      .addCase(deleteMessage.fulfilled, (state, action) => {
        const index = state.messages.findIndex(m => m.id === action.payload);
        if (index !== -1) {
          state.messages[index].deleted = true;
          state.messages[index].content = '';
        }
      })
      // Search Messages
      .addCase(searchMessages.fulfilled, (state, action) => {
        state.searchResults = action.payload;
      });
  },
});

export const { 
  setActiveChat, 
  setTypingUser, 
  removeTypingUser, 
  addMessage, 
  clearSearchResults, 
  clearError 
} = chatSlice.actions;
export default chatSlice.reducer;
