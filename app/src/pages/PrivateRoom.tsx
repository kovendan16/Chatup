import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppSelector } from '@/hooks/redux';
import { privateRoomStorage, userStorage } from '@/utils/localStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Copy, 
  Share2, 
  Users, 
  Link as LinkIcon,
  ArrowLeft,
  Video,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const PrivateRoom = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  
  const [room, setRoom] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newRoomId, setNewRoomId] = useState('');
  const [joinRoomId, setJoinRoomId] = useState('');

  // Load room data
  useEffect(() => {
    if (roomId && user) {
      const roomData = privateRoomStorage.getById(roomId);
      if (roomData) {
        // Join room if not already a participant
        if (!roomData.participants.includes(user.id)) {
          privateRoomStorage.join(roomId, user.id);
        }
        setRoom(roomData);
        loadParticipants(roomData.participants);
      } else {
        toast.error('Room not found');
        navigate('/chat');
      }
    }
  }, [roomId, user, navigate]);

  const loadParticipants = (participantIds: string[]) => {
    const users = participantIds.map(id => userStorage.getById(id)).filter(Boolean);
    setParticipants(users);
  };

  const createRoom = () => {
    if (!user) return;
    
    const newRoom = privateRoomStorage.create(user.id);
    setNewRoomId(newRoom.id);
    setCreateDialogOpen(true);
  };

  const joinRoom = () => {
    if (!joinRoomId.trim() || !user) {
      toast.error('Please enter a room ID');
      return;
    }

    const roomData = privateRoomStorage.getById(joinRoomId.trim());
    if (roomData) {
      navigate(`/room/${joinRoomId.trim()}`);
    } else {
      toast.error('Room not found');
    }
  };

  const copyRoomLink = () => {
    const link = `${window.location.origin}/room/${roomId}`;
    navigator.clipboard.writeText(link);
    toast.success('Room link copied to clipboard');
  };

  const copyRoomId = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      toast.success('Room ID copied to clipboard');
    }
  };

  const startVideoCall = () => {
    toast.info('Video call feature coming soon for private rooms!');
  };

  // Room List / Create / Join View
  if (!roomId) {
    return (
      <div className="h-full p-4 md:p-8 pb-20 md:pb-8 overflow-auto">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold">Private Rooms</h1>
            <p className="text-muted-foreground mt-1">
              Create or join private video chat rooms
            </p>
          </div>

          {/* Create Room Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Create New Room
              </CardTitle>
              <CardDescription>
                Create a private room and invite others to join
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={createRoom} className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create Room
              </Button>
            </CardContent>
          </Card>

          {/* Join Room Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LinkIcon className="w-5 h-5" />
                Join Room
              </CardTitle>
              <CardDescription>
                Enter a room ID to join an existing room
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Enter room ID..."
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value)}
              />
              <Button onClick={joinRoom} className="w-full" disabled={!joinRoomId.trim()}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Join Room
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Create Room Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Room Created!</DialogTitle>
              <DialogDescription>
                Share this room ID or link with others to invite them.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Room ID</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-background p-2 rounded font-mono text-lg">
                    {newRoomId}
                  </code>
                  <Button variant="outline" size="icon" onClick={() => {
                    navigator.clipboard.writeText(newRoomId);
                    toast.success('Copied!');
                  }}>
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <Button 
                className="w-full" 
                onClick={() => navigate(`/room/${newRoomId}`)}
              >
                Enter Room
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Active Room View
  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border bg-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/room')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold">Private Room</h1>
              <p className="text-sm text-muted-foreground">
                {participants.length} participant{participants.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={copyRoomId}>
              <Copy className="w-4 h-4 mr-2" />
              Copy ID
            </Button>
            <Button variant="outline" size="sm" onClick={copyRoomLink}>
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
            <Button size="sm" onClick={startVideoCall}>
              <Video className="w-4 h-4 mr-2" />
              Video Call
            </Button>
          </div>
        </div>
      </div>

      {/* Room Content */}
      <div className="flex-1 p-4 md:p-8 overflow-auto">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Room Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LinkIcon className="w-5 h-5" />
                Room Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Room ID</p>
                <div className="flex items-center gap-2">
                  <code className="bg-muted px-3 py-2 rounded-lg font-mono text-lg">
                    {roomId}
                  </code>
                  <Button variant="ghost" size="icon" onClick={copyRoomId}>
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Room Link</p>
                <div className="flex items-center gap-2">
                  <Input 
                    value={`${window.location.origin}/room/${roomId}`}
                    readOnly
                    className="flex-1"
                  />
                  <Button variant="outline" size="icon" onClick={copyRoomLink}>
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Participants */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Participants
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {participants.map((participant) => (
                  <div 
                    key={participant.id}
                    className="flex flex-col items-center p-4 bg-muted rounded-lg"
                  >
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                      {participant.avatar ? (
                        <img 
                          src={participant.avatar} 
                          alt={participant.name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-2xl font-medium text-primary">
                          {participant.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-center">{participant.name}</p>
                    {participant.id === room?.createdBy && (
                      <Badge variant="secondary" className="mt-1">Host</Badge>
                    )}
                    {participant.id === user?.id && (
                      <Badge variant="outline" className="mt-1">You</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Room Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full" onClick={startVideoCall}>
                <Video className="w-4 h-4 mr-2" />
                Start Video Call
              </Button>
              <Button variant="outline" className="w-full" onClick={copyRoomLink}>
                <Share2 className="w-4 h-4 mr-2" />
                Invite Others
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PrivateRoom;
