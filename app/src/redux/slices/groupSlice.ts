import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { Group, GroupMessage, User } from '@/types';
import { groupStorage, groupMessageStorage, notificationStorage } from '@/utils/localStorage';

interface GroupState {
  groups: Group[];
  activeGroup: string | null;
  messages: GroupMessage[];
  loading: boolean;
  error: string | null;
}

const initialState: GroupState = {
  groups: [],
  activeGroup: null,
  messages: [],
  loading: false,
  error: null,
};

// Async thunks
export const fetchGroups = createAsyncThunk(
  'group/fetchGroups',
  async (_, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    const groups = groupStorage.getByUser(state.auth.user.id);
    return groups;
  }
);

export const createGroup = createAsyncThunk(
  'group/createGroup',
  async ({ name, description, members }: { name: string; description: string; members: string[] }, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    const group = groupStorage.create({
      name,
      description,
      avatar: '',
      createdBy: state.auth.user.id,
      members: [state.auth.user.id, ...members],
    });
    
    // Notify members
    members.forEach(memberId => {
      notificationStorage.create({
        userId: memberId,
        type: 'group',
        title: 'New Group',
        content: `You were added to ${name}`,
        data: { groupId: group.id },
      });
    });
    
    return group;
  }
);

export const updateGroup = createAsyncThunk(
  'group/updateGroup',
  async ({ groupId, updates }: { groupId: string; updates: Partial<Group> }) => {
    const group = groupStorage.update(groupId, updates);
    if (!group) throw new Error('Group not found');
    return group;
  }
);

export const deleteGroup = createAsyncThunk(
  'group/deleteGroup',
  async (groupId: string) => {
    const success = groupStorage.delete(groupId);
    if (!success) throw new Error('Failed to delete group');
    return groupId;
  }
);

export const addMember = createAsyncThunk(
  'group/addMember',
  async ({ groupId, userId }: { groupId: string; userId: string }) => {
    const success = groupStorage.addMember(groupId, userId);
    if (!success) throw new Error('Failed to add member');
    
    const group = groupStorage.getById(groupId);
    
    // Notify new member
    notificationStorage.create({
      userId,
      type: 'group',
      title: 'Added to Group',
      content: `You were added to ${group?.name || 'a group'}`,
      data: { groupId },
    });
    
    return { groupId, userId };
  }
);

export const removeMember = createAsyncThunk(
  'group/removeMember',
  async ({ groupId, userId }: { groupId: string; userId: string }) => {
    const success = groupStorage.removeMember(groupId, userId);
    if (!success) throw new Error('Failed to remove member');
    return { groupId, userId };
  }
);

export const fetchGroupMessages = createAsyncThunk(
  'group/fetchGroupMessages',
  async (groupId: string) => {
    const messages = groupMessageStorage.getByGroup(groupId);
    return messages;
  }
);

export const sendGroupMessage = createAsyncThunk(
  'group/sendGroupMessage',
  async ({ groupId, content, mentions }: { groupId: string; content: string; mentions?: string[] }, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    const message = groupMessageStorage.create({
      groupId,
      senderId: state.auth.user.id,
      content,
      mentions: mentions || [],
    });
    
    // Notify mentioned users
    const group = groupStorage.getById(groupId);
    if (group && mentions) {
      mentions.forEach(userId => {
        if (userId !== state.auth.user!.id) {
          notificationStorage.create({
            userId,
            type: 'group',
            title: 'Mentioned in Group',
            content: `${state.auth.user!.name} mentioned you in ${group.name}`,
            data: { groupId, messageId: message.id },
          });
        }
      });
    }
    
    return message;
  }
);

export const editGroupMessage = createAsyncThunk(
  'group/editGroupMessage',
  async ({ messageId, content }: { messageId: string; content: string }) => {
    const message = groupMessageStorage.update(messageId, content);
    if (!message) throw new Error('Message not found');
    return message;
  }
);

export const deleteGroupMessage = createAsyncThunk(
  'group/deleteGroupMessage',
  async (messageId: string) => {
    const success = groupMessageStorage.delete(messageId);
    if (!success) throw new Error('Failed to delete message');
    return messageId;
  }
);

export const searchGroups = createAsyncThunk(
  'group/searchGroups',
  async (query: string) => {
    return groupStorage.getAll().filter(g => 
      g.name.toLowerCase().includes(query.toLowerCase()) ||
      g.description.toLowerCase().includes(query.toLowerCase())
    );
  }
);

// Slice
const groupSlice = createSlice({
  name: 'group',
  initialState,
  reducers: {
    setActiveGroup: (state, action: PayloadAction<string | null>) => {
      state.activeGroup = action.payload;
      state.messages = [];
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Groups
      .addCase(fetchGroups.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchGroups.fulfilled, (state, action) => {
        state.loading = false;
        state.groups = action.payload;
      })
      .addCase(fetchGroups.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch groups';
      })
      // Create Group
      .addCase(createGroup.fulfilled, (state, action) => {
        state.groups.push(action.payload);
      })
      // Update Group
      .addCase(updateGroup.fulfilled, (state, action) => {
        const index = state.groups.findIndex(g => g.id === action.payload.id);
        if (index !== -1) {
          state.groups[index] = action.payload;
        }
      })
      // Delete Group
      .addCase(deleteGroup.fulfilled, (state, action) => {
        state.groups = state.groups.filter(g => g.id !== action.payload);
        if (state.activeGroup === action.payload) {
          state.activeGroup = null;
        }
      })
      // Fetch Group Messages
      .addCase(fetchGroupMessages.fulfilled, (state, action) => {
        state.messages = action.payload;
      })
      // Send Group Message
      .addCase(sendGroupMessage.fulfilled, (state, action) => {
        state.messages.push(action.payload);
      })
      // Edit Group Message
      .addCase(editGroupMessage.fulfilled, (state, action) => {
        const index = state.messages.findIndex(m => m.id === action.payload.id);
        if (index !== -1) {
          state.messages[index] = action.payload;
        }
      })
      // Delete Group Message
      .addCase(deleteGroupMessage.fulfilled, (state, action) => {
        const index = state.messages.findIndex(m => m.id === action.payload);
        if (index !== -1) {
          state.messages[index].deleted = true;
          state.messages[index].content = '';
        }
      })
      // Search Groups
      .addCase(searchGroups.fulfilled, (state, action) => {
        state.groups = action.payload;
      });
  },
});

export const { setActiveGroup, clearError } = groupSlice.actions;
export default groupSlice.reducer;
