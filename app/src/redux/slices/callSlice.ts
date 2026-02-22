import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { Call, User } from '@/types';
import { callStorage } from '@/utils/webrtc';
import { notificationStorage } from '@/utils/localStorage';

interface CallState {
  activeCall: Call | null;
  incomingCall: Call | null;
  callDuration: number;
  isMuted: boolean;
  isVideoOff: boolean;
  isScreenSharing: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: CallState = {
  activeCall: null,
  incomingCall: null,
  callDuration: 0,
  isMuted: false,
  isVideoOff: false,
  isScreenSharing: false,
  loading: false,
  error: null,
};

// Async thunks
export const initiateCall = createAsyncThunk(
  'call/initiateCall',
  async ({ receiverId, type }: { receiverId: string; type: 'video' | 'audio' }, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    const call = callStorage.createCall({
      callerId: state.auth.user.id,
      receiverId,
      type,
      status: 'pending',
    });
    
    // Create notification for receiver
    notificationStorage.create({
      userId: receiverId,
      type: 'call',
      title: 'Incoming Call',
      content: `${state.auth.user.name} is calling you`,
      data: { callId: call.id, type },
    });
    
    return call;
  }
);

export const acceptCall = createAsyncThunk(
  'call/acceptCall',
  async (callId: string, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) throw new Error('Not authenticated');
    
    const call = callStorage.updateCall(callId, {
      status: 'active',
      startTime: new Date().toISOString(),
    });
    
    if (!call) throw new Error('Call not found');
    return call;
  }
);

export const rejectCall = createAsyncThunk(
  'call/rejectCall',
  async (callId: string) => {
    const call = callStorage.updateCall(callId, {
      status: 'rejected',
      endTime: new Date().toISOString(),
    });
    
    if (!call) throw new Error('Call not found');
    return call;
  }
);

export const endCall = createAsyncThunk(
  'call/endCall',
  async (callId: string) => {
    const call = callStorage.updateCall(callId, {
      status: 'ended',
      endTime: new Date().toISOString(),
    });
    
    if (!call) throw new Error('Call not found');
    return call;
  }
);

export const checkIncomingCalls = createAsyncThunk(
  'call/checkIncomingCalls',
  async (_, { getState }) => {
    const state = getState() as { auth: { user: User | null } };
    if (!state.auth.user) return null;
    
    const call = callStorage.getActiveCallForUser(state.auth.user.id);
    
    if (call && call.receiverId === state.auth.user.id && call.status === 'pending') {
      return call;
    }
    
    return null;
  }
);

// Slice
const callSlice = createSlice({
  name: 'call',
  initialState,
  reducers: {
    setActiveCall: (state, action: PayloadAction<Call | null>) => {
      state.activeCall = action.payload;
    },
    setIncomingCall: (state, action: PayloadAction<Call | null>) => {
      state.incomingCall = action.payload;
    },
    incrementCallDuration: (state) => {
      state.callDuration += 1;
    },
    resetCallDuration: (state) => {
      state.callDuration = 0;
    },
    toggleMute: (state) => {
      state.isMuted = !state.isMuted;
    },
    toggleVideo: (state) => {
      state.isVideoOff = !state.isVideoOff;
    },
    setScreenSharing: (state, action: PayloadAction<boolean>) => {
      state.isScreenSharing = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Initiate Call
      .addCase(initiateCall.pending, (state) => {
        state.loading = true;
      })
      .addCase(initiateCall.fulfilled, (state, action) => {
        state.loading = false;
        state.activeCall = action.payload;
      })
      .addCase(initiateCall.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to initiate call';
      })
      // Accept Call
      .addCase(acceptCall.fulfilled, (state, action) => {
        state.activeCall = action.payload;
        state.incomingCall = null;
        state.callDuration = 0;
      })
      // Reject Call
      .addCase(rejectCall.fulfilled, (state) => {
        state.incomingCall = null;
      })
      // End Call
      .addCase(endCall.fulfilled, (state) => {
        state.activeCall = null;
        state.callDuration = 0;
        state.isMuted = false;
        state.isVideoOff = false;
        state.isScreenSharing = false;
      })
      // Check Incoming Calls
      .addCase(checkIncomingCalls.fulfilled, (state, action) => {
        if (action.payload && !state.activeCall) {
          state.incomingCall = action.payload;
        }
      });
  },
});

export const {
  setActiveCall,
  setIncomingCall,
  incrementCallDuration,
  resetCallDuration,
  toggleMute,
  toggleVideo,
  setScreenSharing,
  clearError,
} = callSlice.actions;
export default callSlice.reducer;
