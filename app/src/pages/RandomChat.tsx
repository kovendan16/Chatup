import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { fetchUsers } from '@/redux/slices/userSlice';
import { sendMessage } from '@/redux/slices/chatSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { 
  Shuffle, 
  Send, 
  SkipForward, 
  Power, 
  User,
  MessageSquare,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import type { Message } from '@/types';
import { messageStorage } from '@/utils/localStorage';
import { formatDistanceToNow } from '@/utils/date';

interface RandomUser {
  id: string;
  name: string;
  avatar: string;
  isAnonymous: boolean;
}

const RandomChat = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { users } = useAppSelector((state) => state.user);
  
  const [isActive, setIsActive] = useState(false);
  const [matchedUser, setMatchedUser] = useState<RandomUser | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Fetch users on mount
  useEffect(() => {
    dispatch(fetchUsers());
  }, [dispatch]);

  // Poll for new messages
  useEffect(() => {
    if (!matchedUser || !isActive) return;

    const interval = setInterval(() => {
      if (matchedUser && user) {
        const newMessages = messageStorage.getBetweenUsers(user.id, matchedUser.id);
        setMessages(newMessages);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [matchedUser, isActive, user]);

  const findRandomMatch = () => {
    setIsSearching(true);
    
    // Simulate searching delay
    setTimeout(() => {
      const availableUsers = users.filter(u => u.id !== user?.id);
      
      if (availableUsers.length === 0) {
        // Create an anonymous bot user if no real users
        const anonymousUsers: RandomUser[] = [
          { id: 'anon_1', name: 'Anonymous User 1', avatar: '', isAnonymous: true },
          { id: 'anon_2', name: 'Anonymous User 2', avatar: '', isAnonymous: true },
          { id: 'anon_3', name: 'Anonymous User 3', avatar: '', isAnonymous: true },
        ];
        const randomAnon = anonymousUsers[Math.floor(Math.random() * anonymousUsers.length)];
        setMatchedUser(randomAnon);
      } else {
        const randomUser = availableUsers[Math.floor(Math.random() * availableUsers.length)];
        setMatchedUser({
          id: randomUser.id,
          name: randomUser.name,
          avatar: randomUser.avatar,
          isAnonymous: false,
        });
      }
      
      setIsSearching(false);
      setIsActive(true);
      toast.success('Matched with a random user!');
    }, 1500);
  };

  const skipUser = () => {
    setMatchedUser(null);
    setMessages([]);
    findRandomMatch();
  };

  const stopRandomChat = () => {
    setIsActive(false);
    setMatchedUser(null);
    setMessages([]);
    toast.info('Random chat ended');
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !matchedUser || !user) return;

    try {
      // For anonymous users, just add to local state
      if (matchedUser.isAnonymous) {
        const newMessage: Message = {
          id: Date.now().toString(),
          senderId: user.id,
          receiverId: matchedUser.id,
          content: messageInput,
          timestamp: new Date().toISOString(),
          edited: false,
          deleted: false,
          reactions: [],
        };
        setMessages(prev => [...prev, newMessage]);
        
        // Simulate reply from anonymous user
        setTimeout(() => {
          const replies = [
            'Hey! How are you?',
            'That\'s interesting!',
            'Tell me more about yourself.',
            'What do you like to do for fun?',
            'Nice to meet you!',
            'Where are you from?',
            'That\'s cool!',
            'I agree with you.',
          ];
          const randomReply = replies[Math.floor(Math.random() * replies.length)];
          const replyMessage: Message = {
            id: (Date.now() + 1).toString(),
            senderId: matchedUser.id,
            receiverId: user.id,
            content: randomReply,
            timestamp: new Date().toISOString(),
            edited: false,
            deleted: false,
            reactions: [],
          };
          setMessages(prev => [...prev, replyMessage]);
        }, 2000);
      } else {
        // For real users, use the actual message system
        await dispatch(sendMessage({ 
          receiverId: matchedUser.id, 
          content: messageInput 
        })).unwrap();
        
        // Refresh messages
        const newMessages = messageStorage.getBetweenUsers(user.id, matchedUser.id);
        setMessages(newMessages);
      }
      
      setMessageInput('');
    } catch (err: any) {
      toast.error(err || 'Failed to send message');
    }
  };

  if (!isActive) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Shuffle className="w-10 h-10 text-primary" />
            </div>
            <CardTitle className="text-2xl">Random Chat</CardTitle>
            <CardDescription>
              Connect with random users anonymously. Skip anytime you want.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                How it works:
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Click "Start" to find a random match</li>
                <li>• Chat anonymously with other users</li>
                <li>• Skip to find someone new</li>
                <li>• Your identity stays private</li>
              </ul>
            </div>
            
            <Button 
              onClick={findRandomMatch} 
              className="w-full"
              size="lg"
              disabled={isSearching}
            >
              {isSearching ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Finding match...
                </>
              ) : (
                <>
                  <Shuffle className="w-5 h-5 mr-2" />
                  Start Random Chat
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border bg-card flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10">
            <AvatarImage src={matchedUser?.avatar} />
            <AvatarFallback className="bg-primary/10">
              <User className="w-5 h-5 text-primary" />
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-medium">{matchedUser?.name}</p>
              <Badge variant="secondary" className="text-xs">Anonymous</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Random Match</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={skipUser}>
            <SkipForward className="w-4 h-4 mr-2" />
            Skip
          </Button>
          <Button variant="destructive" size="sm" onClick={stopRandomChat}>
            <Power className="w-4 h-4 mr-2" />
            Stop
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Say hello to {matchedUser?.name}!</p>
            </div>
          ) : (
            messages.map((message) => {
              const isOwn = message.senderId === user?.id;
              
              return (
                <div
                  key={message.id}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] ${
                      isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted'
                    } rounded-2xl px-4 py-2`}
                  >
                    <p>{message.content}</p>
                    <span className={`text-xs ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                      {formatDistanceToNow(message.timestamp)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t border-border bg-card">
        <div className="flex items-center gap-2">
          <Input
            placeholder="Type a message..."
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            className="flex-1"
          />
          <Button onClick={handleSendMessage} disabled={!messageInput.trim()}>
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default RandomChat;
