import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { acceptCall, rejectCall, setIncomingCall } from '@/redux/slices/callSlice';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Phone, PhoneOff, Video, Mic } from 'lucide-react';
import { toast } from 'sonner';
import { userStorage } from '@/utils/localStorage';

const IncomingCallModal = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { incomingCall } = useAppSelector((state) => state.call);
  const [caller, setCaller] = useState<any>(null);
  const [ringtone, setRingtone] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (incomingCall) {
      const callerData = userStorage.getById(incomingCall.callerId);
      setCaller(callerData);
      
      // Play ringtone
      const audio = new Audio('/notification.mp3');
      audio.loop = true;
      audio.play().catch(() => {
        // Audio autoplay blocked
      });
      setRingtone(audio);
    }

    return () => {
      if (ringtone) {
        ringtone.pause();
        ringtone.currentTime = 0;
      }
    };
  }, [incomingCall]);

  const handleAccept = async () => {
    if (!incomingCall) return;

    if (ringtone) {
      ringtone.pause();
      ringtone.currentTime = 0;
    }

    try {
      await dispatch(acceptCall(incomingCall.id)).unwrap();
      dispatch(setIncomingCall(null));
      navigate(`/call/${incomingCall.id}`);
    } catch (err: any) {
      toast.error(err || 'Failed to accept call');
    }
  };

  const handleReject = async () => {
    if (!incomingCall) return;

    if (ringtone) {
      ringtone.pause();
      ringtone.currentTime = 0;
    }

    try {
      await dispatch(rejectCall(incomingCall.id)).unwrap();
      dispatch(setIncomingCall(null));
    } catch (err: any) {
      toast.error(err || 'Failed to reject call');
    }
  };

  if (!incomingCall || !caller) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-sm w-full p-8 text-center animate-in fade-in zoom-in duration-300">
        {/* Caller Avatar */}
        <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
          {caller.avatar ? (
            <img 
              src={caller.avatar} 
              alt={caller.name}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <span className="text-4xl font-medium text-primary">
              {caller.name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        {/* Caller Info */}
        <h2 className="text-2xl font-bold mb-2">{caller.name}</h2>
        <p className="text-muted-foreground mb-6 flex items-center justify-center gap-2">
          {incomingCall.type === 'video' ? (
            <>
              <Video className="w-4 h-4" />
              Incoming video call...
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              Incoming audio call...
            </>
          )}
        </p>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-6">
          <Button
            variant="destructive"
            size="lg"
            className="w-16 h-16 rounded-full"
            onClick={handleReject}
          >
            <PhoneOff className="w-6 h-6" />
          </Button>
          
          <Button
            size="lg"
            className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600"
            onClick={handleAccept}
          >
            <Phone className="w-6 h-6" />
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default IncomingCallModal;
