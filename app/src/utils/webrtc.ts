import type { Call } from '@/types';

// STUN servers configuration
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export class WebRTCManager {
  private peerConnection: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private onRemoteStream: (stream: MediaStream) => void;
  private onIceCandidate: (candidate: RTCIceCandidate) => void;
  private onConnectionStateChange: (state: RTCPeerConnectionState) => void;

  constructor(
    onRemoteStream: (stream: MediaStream) => void,
    onIceCandidate: (candidate: RTCIceCandidate) => void,
    onConnectionStateChange: (state: RTCPeerConnectionState) => void
  ) {
    this.onRemoteStream = onRemoteStream;
    this.onIceCandidate = onIceCandidate;
    this.onConnectionStateChange = onConnectionStateChange;
  }

  // Initialize peer connection
  private createPeerConnection(): RTCPeerConnection {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.onIceCandidate(event.candidate);
      }
    };

    pc.ontrack = (event) => {
      this.remoteStream = event.streams[0];
      this.onRemoteStream(event.streams[0]);
    };

    pc.onconnectionstatechange = () => {
      this.onConnectionStateChange(pc.connectionState);
    };

    return pc;
  }

  // Get local media stream
  async getLocalStream(video: boolean = true, audio: boolean = true): Promise<MediaStream> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: video ? { width: 1280, height: 720 } : false,
        audio: audio,
      });
      return this.localStream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      throw error;
    }
  }

  // Start screen sharing
  async startScreenShare(): Promise<MediaStream> {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      if (this.peerConnection) {
        const videoSender = this.peerConnection.getSenders().find(
          sender => sender.track?.kind === 'video'
        );

        if (videoSender) {
          const screenTrack = screenStream.getVideoTracks()[0];
          await videoSender.replaceTrack(screenTrack);

          // Handle when user stops screen sharing
          screenTrack.onended = async () => {
            if (this.localStream) {
              const cameraTrack = this.localStream.getVideoTracks()[0];
              if (cameraTrack && videoSender) {
                await videoSender.replaceTrack(cameraTrack);
              }
            }
          };
        }
      }

      return screenStream;
    } catch (error) {
      console.error('Error starting screen share:', error);
      throw error;
    }
  }

  // Initialize call (as caller)
  async initializeCall(video: boolean = true, audio: boolean = true): Promise<RTCSessionDescriptionInit> {
    this.peerConnection = this.createPeerConnection();
    
    const stream = await this.getLocalStream(video, audio);
    
    stream.getTracks().forEach(track => {
      if (this.peerConnection && this.localStream) {
        this.peerConnection.addTrack(track, this.localStream);
      }
    });

    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);

    return offer;
  }

  // Answer call (as receiver)
  async answerCall(offer: RTCSessionDescriptionInit, video: boolean = true, audio: boolean = true): Promise<RTCSessionDescriptionInit> {
    this.peerConnection = this.createPeerConnection();
    
    const stream = await this.getLocalStream(video, audio);
    
    stream.getTracks().forEach(track => {
      if (this.peerConnection && this.localStream) {
        this.peerConnection.addTrack(track, this.localStream);
      }
    });

    await this.peerConnection.setRemoteDescription(offer);
    
    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);

    return answer;
  }

  // Set remote description (for answer)
  async setRemoteDescription(description: RTCSessionDescriptionInit): Promise<void> {
    if (this.peerConnection) {
      await this.peerConnection.setRemoteDescription(description);
    }
  }

  // Add ICE candidate
  async addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    if (this.peerConnection) {
      await this.peerConnection.addIceCandidate(candidate);
    }
  }

  // Toggle microphone
  toggleMic(): boolean {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        return audioTrack.enabled;
      }
    }
    return false;
  }

  // Toggle camera
  toggleCamera(): boolean {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        return videoTrack.enabled;
      }
    }
    return false;
  }

  // Check if mic is enabled
  isMicEnabled(): boolean {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      return audioTrack ? audioTrack.enabled : false;
    }
    return false;
  }

  // Check if camera is enabled
  isCameraEnabled(): boolean {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      return videoTrack ? videoTrack.enabled : false;
    }
    return false;
  }

  // End call and cleanup
  endCall(): void {
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    if (this.remoteStream) {
      this.remoteStream.getTracks().forEach(track => track.stop());
      this.remoteStream = null;
    }

    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
  }

  // Get local stream
  getLocalStreamInstance(): MediaStream | null {
    return this.localStream;
  }

  // Get remote stream
  getRemoteStreamInstance(): MediaStream | null {
    return this.remoteStream;
  }
}

// Call storage for signaling (using localStorage)
export const callStorage = {
  getCalls: (): Call[] => {
    const calls = localStorage.getItem('tmu_calls');
    return calls ? JSON.parse(calls) : [];
  },

  createCall: (callData: Omit<Call, 'id'>): Call => {
    const calls = callStorage.getCalls();
    const newCall: Call = {
      ...callData,
      id: Date.now().toString(36) + Math.random().toString(36).substr(2),
    };
    calls.push(newCall);
    localStorage.setItem('tmu_calls', JSON.stringify(calls));
    return newCall;
  },

  updateCall: (id: string, updates: Partial<Call>): Call | null => {
    const calls = callStorage.getCalls();
    const index = calls.findIndex(c => c.id === id);
    if (index !== -1) {
      calls[index] = { ...calls[index], ...updates };
      localStorage.setItem('tmu_calls', JSON.stringify(calls));
      return calls[index];
    }
    return null;
  },

  getCallById: (id: string): Call | undefined => {
    const calls = callStorage.getCalls();
    return calls.find(c => c.id === id);
  },

  deleteCall: (id: string): void => {
    const calls = callStorage.getCalls();
    const filtered = calls.filter(c => c.id !== id);
    localStorage.setItem('tmu_calls', JSON.stringify(filtered));
  },

  // Get active call for user
  getActiveCallForUser: (userId: string): Call | undefined => {
    const calls = callStorage.getCalls();
    return calls.find(c => 
      (c.callerId === userId || c.receiverId === userId) &&
      (c.status === 'pending' || c.status === 'active')
    );
  },

  // Listen for call changes (simulating real-time)
  listenForCalls: (userId: string, callback: (call: Call) => void): (() => void) => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'tmu_calls') {
        const calls = callStorage.getCalls();
        const relevantCall = calls.find(c => 
          (c.callerId === userId || c.receiverId === userId) &&
          (c.status === 'pending' || c.status === 'active')
        );
        if (relevantCall) {
          callback(relevantCall);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  },
};

// Format call duration
export const formatCallDuration = (startTime: string, endTime?: string): string => {
  const start = new Date(startTime).getTime();
  const end = endTime ? new Date(endTime).getTime() : Date.now();
  const duration = Math.floor((end - start) / 1000);

  const hours = Math.floor(duration / 3600);
  const minutes = Math.floor((duration % 3600) / 60);
  const seconds = duration % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

export default WebRTCManager;
