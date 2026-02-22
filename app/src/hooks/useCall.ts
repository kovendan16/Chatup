import { useState, useRef, useCallback, useEffect } from 'react';
import { WebRTCManager } from '@/utils/webrtc';

interface UseCallProps {
  onRemoteStream?: (stream: MediaStream) => void;
  onConnectionStateChange?: (state: RTCPeerConnectionState) => void;
}

export const useCall = ({ onRemoteStream, onConnectionStateChange }: UseCallProps = {}) => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  
  const webrtcRef = useRef<WebRTCManager | null>(null);

  const handleRemoteStream = useCallback((stream: MediaStream) => {
    setRemoteStream(stream);
    onRemoteStream?.(stream);
  }, [onRemoteStream]);

  const handleIceCandidate = useCallback((candidate: RTCIceCandidate) => {
    // In a real app, this would be sent to the other peer via signaling server
    console.log('ICE Candidate:', candidate);
  }, []);

  const handleConnectionStateChange = useCallback((state: RTCPeerConnectionState) => {
    setConnectionState(state);
    onConnectionStateChange?.(state);
  }, [onConnectionStateChange]);

  const initializeWebRTC = useCallback(() => {
    webrtcRef.current = new WebRTCManager(
      handleRemoteStream,
      handleIceCandidate,
      handleConnectionStateChange
    );
  }, [handleRemoteStream, handleIceCandidate, handleConnectionStateChange]);

  const startCall = useCallback(async (video: boolean = true, audio: boolean = true) => {
    if (!webrtcRef.current) {
      initializeWebRTC();
    }

    try {
      const stream = await webrtcRef.current!.getLocalStream(video, audio);
      setLocalStream(stream);
      const offer = await webrtcRef.current!.initializeCall(video, audio);
      return offer;
    } catch (error) {
      console.error('Error starting call:', error);
      throw error;
    }
  }, [initializeWebRTC]);

  const answerCall = useCallback(async (offer: RTCSessionDescriptionInit, video: boolean = true, audio: boolean = true) => {
    if (!webrtcRef.current) {
      initializeWebRTC();
    }

    try {
      const stream = await webrtcRef.current!.getLocalStream(video, audio);
      setLocalStream(stream);
      const answer = await webrtcRef.current!.answerCall(offer, video, audio);
      return answer;
    } catch (error) {
      console.error('Error answering call:', error);
      throw error;
    }
  }, [initializeWebRTC]);

  const setRemoteDescription = useCallback(async (description: RTCSessionDescriptionInit) => {
    if (webrtcRef.current) {
      await webrtcRef.current.setRemoteDescription(description);
    }
  }, []);

  const addIceCandidate = useCallback(async (candidate: RTCIceCandidateInit) => {
    if (webrtcRef.current) {
      await webrtcRef.current.addIceCandidate(candidate);
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (webrtcRef.current) {
      const enabled = webrtcRef.current.toggleMic();
      setIsMuted(!enabled);
      return !enabled;
    }
    return false;
  }, []);

  const toggleVideo = useCallback(() => {
    if (webrtcRef.current) {
      const enabled = webrtcRef.current.toggleCamera();
      setIsVideoOff(!enabled);
      return !enabled;
    }
    return false;
  }, []);

  const startScreenShare = useCallback(async () => {
    if (webrtcRef.current) {
      try {
        await webrtcRef.current.startScreenShare();
        setIsScreenSharing(true);
        return true;
      } catch (error) {
        console.error('Error starting screen share:', error);
        return false;
      }
    }
    return false;
  }, []);

  const endCall = useCallback(() => {
    if (webrtcRef.current) {
      webrtcRef.current.endCall();
    }
    setLocalStream(null);
    setRemoteStream(null);
    setIsMuted(false);
    setIsVideoOff(false);
    setIsScreenSharing(false);
    setConnectionState('closed');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (webrtcRef.current) {
        webrtcRef.current.endCall();
      }
    };
  }, []);

  return {
    localStream,
    remoteStream,
    isMuted,
    isVideoOff,
    isScreenSharing,
    connectionState,
    startCall,
    answerCall,
    setRemoteDescription,
    addIceCandidate,
    toggleMute,
    toggleVideo,
    startScreenShare,
    endCall,
  };
};

export default useCall;
