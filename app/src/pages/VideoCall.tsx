import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { endCall, acceptCall, incrementCallDuration, resetCallDuration } from '@/redux/slices/callSlice';
import { useCall } from '@/hooks/useCall';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  PhoneOff, 
  MonitorUp,
  MonitorX,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { callStorage, formatCallDuration } from '@/utils/webrtc';
import { userStorage } from '@/utils/localStorage';

const VideoCall = () => {
  const { callId } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { callDuration } = useAppSelector((state) => state.call);
  
  const [call, setCall] = useState<any>(null);
  const [otherUser, setOtherUser] = useState<any>(null);
  const [isConnecting, setIsConnecting] = useState(true);
  const [callTimer, setCallTimer] = useState<ReturnType<typeof setInterval> | null>(null);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const {
    localStream,
    remoteStream,
    isMuted,
    isVideoOff,
    isScreenSharing,
    startCall,
    answerCall,
    toggleMute,
    toggleVideo,
    startScreenShare,
    endCall: endWebRTCCall,
  } = useCall({
    onRemoteStream: (stream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream;
      }
    },
  });

  // Load call data
  useEffect(() => {
    if (!callId) return;

    const callData = callStorage.getCallById(callId);
    if (!callData) {
      toast.error('Call not found');
      navigate('/chat');
      return;
    }

    setCall(callData);
    
    const otherUserId = callData.callerId === user?.id ? callData.receiverId : callData.callerId;
    const otherUserData = userStorage.getById(otherUserId);
    setOtherUser(otherUserData);

    // Initialize call
    initializeCall(callData);
  }, [callId, user]);

  // Set local video stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // Call timer
  useEffect(() => {
    if (call?.status === 'active' && !callTimer) {
      const timer = setInterval(() => {
        dispatch(incrementCallDuration());
      }, 1000);
      setCallTimer(timer);
    }

    return () => {
      if (callTimer) {
        clearInterval(callTimer);
      }
    };
  }, [call?.status, callTimer, dispatch]);

  const initializeCall = async (callData: any) => {
    try {
      setIsConnecting(true);

      if (callData.callerId === user?.id) {
        // We are the caller
        await startCall(callData.type === 'video', true);
      } else {
        // We are the receiver - accept the call
        if (callData.status === 'pending') {
          await answerCall(callData.offer, callData.type === 'video', true);
          dispatch(acceptCall(callData.id));
        }
      }

      setIsConnecting(false);
    } catch (error) {
      console.error('Error initializing call:', error);
      toast.error('Failed to initialize call');
      navigate('/chat');
    }
  };

  const handleEndCall = () => {
    if (callTimer) {
      clearInterval(callTimer);
    }

    endWebRTCCall();
    
    if (callId) {
      dispatch(endCall(callId));
    }

    dispatch(resetCallDuration());
    navigate('/chat');
  };

  const handleToggleMute = () => {
    toggleMute();
    toast.info(isMuted ? 'Microphone unmuted' : 'Microphone muted');
  };

  const handleToggleVideo = () => {
    toggleVideo();
    toast.info(isVideoOff ? 'Camera turned on' : 'Camera turned off');
  };

  const handleScreenShare = async () => {
    if (isScreenSharing) {
      // Stop screen sharing - revert to camera
      toast.info('Screen sharing stopped');
    } else {
      const success = await startScreenShare();
      if (success) {
        toast.success('Screen sharing started');
      } else {
        toast.error('Failed to start screen sharing');
      }
    }
  };

  if (!call || !otherUser) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between bg-card">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
            <span className="text-primary-foreground font-medium">
              {otherUser.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <p className="font-medium">{otherUser.name}</p>
            <p className="text-sm text-muted-foreground">
              {isConnecting ? 'Connecting...' : 
               call.status === 'active' ? formatCallDuration(new Date().toISOString()) :
               'Call ended'}
            </p>
          </div>
        </div>
        
        {call.status === 'active' && (
          <div className="text-lg font-mono">
            {Math.floor(callDuration / 60).toString().padStart(2, '0')}:
            {(callDuration % 60).toString().padStart(2, '0')}
          </div>
        )}
      </div>

      {/* Video Area */}
      <div className="flex-1 relative bg-muted/50 p-4">
        {/* Remote Video (Main) */}
        <div className="w-full h-full flex items-center justify-center">
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover rounded-2xl max-w-4xl max-h-[80vh]"
            />
          ) : (
            <Card className="w-64 h-64 flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-4xl font-medium text-primary">
                    {otherUser.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <p className="text-muted-foreground">
                  {isConnecting ? 'Connecting...' : 'Waiting for video...'}
                </p>
              </div>
            </Card>
          )}
        </div>

        {/* Local Video (Picture-in-Picture) */}
        <div className="absolute bottom-8 right-8 w-48 h-36 bg-card rounded-xl overflow-hidden shadow-lg border border-border">
          {localStream ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <span className="text-2xl font-medium">
                {user?.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          
          {/* Local video indicators */}
          <div className="absolute bottom-2 left-2 flex gap-1">
            {isMuted && (
              <div className="w-6 h-6 bg-destructive rounded-full flex items-center justify-center">
                <MicOff className="w-3 h-3 text-white" />
              </div>
            )}
            {isVideoOff && (
              <div className="w-6 h-6 bg-destructive rounded-full flex items-center justify-center">
                <VideoOff className="w-3 h-3 text-white" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="p-6 border-t border-border bg-card">
        <div className="flex items-center justify-center gap-4">
          {/* Mute */}
          <Button
            variant={isMuted ? 'destructive' : 'secondary'}
            size="icon"
            className="w-14 h-14 rounded-full"
            onClick={handleToggleMute}
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </Button>

          {/* Video */}
          <Button
            variant={isVideoOff ? 'destructive' : 'secondary'}
            size="icon"
            className="w-14 h-14 rounded-full"
            onClick={handleToggleVideo}
          >
            {isVideoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
          </Button>

          {/* Screen Share */}
          <Button
            variant={isScreenSharing ? 'default' : 'secondary'}
            size="icon"
            className="w-14 h-14 rounded-full"
            onClick={handleScreenShare}
          >
            {isScreenSharing ? <MonitorX className="w-6 h-6" /> : <MonitorUp className="w-6 h-6" />}
          </Button>

          {/* End Call */}
          <Button
            variant="destructive"
            size="icon"
            className="w-14 h-14 rounded-full"
            onClick={handleEndCall}
          >
            <PhoneOff className="w-6 h-6" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default VideoCall;
