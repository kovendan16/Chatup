import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { fetchUsers, blockUser, unblockUser, reportUser } from '@/redux/slices/userSlice';
import { 
  fetchMessages, 
  sendMessage, 
  editMessage, 
  deleteMessage,
  addReaction,
  setActiveChat 
} from '@/redux/slices/chatSlice';
import { initiateCall } from '@/redux/slices/callSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { 
  Send, 
  Phone, 
  Video, 
  MoreVertical, 
  Search, 
  Ban, 
  Flag, 
  Trash2, 
  Edit2, 
  Smile,
  Check,
  CheckCheck,
  X,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import EmojiPicker from 'emoji-picker-react';
import { formatDistanceToNow } from '@/utils/date';

const Chat = () => {
  const { userId } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { users, blockedUsers } = useAppSelector((state) => state.user);
  const { messages, loading: messagesLoading } = useAppSelector((state) => state.chat);
  
  const [messageInput, setMessageInput] = useState('');
  const [editingMessage, setEditingMessage] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Fetch users on mount
  useEffect(() => {
    dispatch(fetchUsers());
  }, [dispatch]);

  // Set active chat when userId changes
  useEffect(() => {
    if (userId) {
      dispatch(setActiveChat({ userId, type: 'user' }));
      dispatch(fetchMessages(userId));
    } else {
      dispatch(setActiveChat({ userId: null, type: null }));
    }
  }, [userId, dispatch]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const activeUser = users.find(u => u.id === userId);
  const isBlocked = userId ? blockedUsers.includes(userId) : false;

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !userId) return;

    try {
      await dispatch(sendMessage({ 
        receiverId: userId, 
        content: messageInput 
      })).unwrap();
      setMessageInput('');
    } catch (err: any) {
      toast.error(err || 'Failed to send message');
    }
  };

  const handleEditMessage = async (messageId: string) => {
    if (!editContent.trim()) return;

    try {
      await dispatch(editMessage({ messageId, content: editContent })).unwrap();
      setEditingMessage(null);
      setEditContent('');
      toast.success('Message updated');
    } catch (err: any) {
      toast.error(err || 'Failed to edit message');
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await dispatch(deleteMessage(messageId)).unwrap();
      toast.success('Message deleted');
    } catch (err: any) {
      toast.error(err || 'Failed to delete message');
    }
  };

  const handleBlockUser = async () => {
    if (!userId) return;

    try {
      if (isBlocked) {
        await dispatch(unblockUser(userId)).unwrap();
        toast.success('User unblocked');
      } else {
        await dispatch(blockUser(userId)).unwrap();
        toast.success('User blocked');
      }
    } catch (err: any) {
      toast.error(err || 'Failed to block/unblock user');
    }
  };

  const handleReportUser = async () => {
    if (!userId || !reportReason.trim()) return;

    try {
      await dispatch(reportUser({ userId, reason: reportReason })).unwrap();
      setReportDialogOpen(false);
      setReportReason('');
      toast.success('User reported');
    } catch (err: any) {
      toast.error(err || 'Failed to report user');
    }
  };

  const handleVideoCall = async () => {
    if (!userId) return;

    try {
      const call = await dispatch(initiateCall({ receiverId: userId, type: 'video' })).unwrap();
      navigate(`/call/${call.id}`);
    } catch (err: any) {
      toast.error(err || 'Failed to start call');
    }
  };

  const handleAudioCall = async () => {
    if (!userId) return;

    try {
      const call = await dispatch(initiateCall({ receiverId: userId, type: 'audio' })).unwrap();
      navigate(`/call/${call.id}`);
    } catch (err: any) {
      toast.error(err || 'Failed to start call');
    }
  };

  const onEmojiClick = (emojiData: any) => {
    setMessageInput(prev => prev + emojiData.emoji);
    setShowEmojiPicker(false);
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Chat List Sidebar
  const ChatList = () => (
    <div className="w-full md:w-80 bg-card border-r border-border flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h2 className="text-xl font-bold mb-3">Chats</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* User List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {filteredUsers.map((u) => (
            <button
              key={u.id}
              onClick={() => navigate(`/chat/${u.id}`)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors ${
                userId === u.id 
                  ? 'bg-primary text-primary-foreground' 
                  : 'hover:bg-accent'
              }`}
            >
              <div className="relative">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={u.avatar} />
                  <AvatarFallback>{u.name.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                {u.isOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-card" />
                )}
              </div>
              <div className="flex-1 text-left">
                <p className={`font-medium ${userId === u.id ? 'text-primary-foreground' : 'text-foreground'}`}>
                  {u.name}
                </p>
                <p className={`text-sm truncate ${userId === u.id ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                  {u.status}
                </p>
              </div>
            </button>
          ))}
          {filteredUsers.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No users found
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );

  // Chat Window
  const ChatWindow = () => {
    if (!activeUser) {
      return (
        <div className="flex-1 flex items-center justify-center bg-muted/30">
          <div className="text-center">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Send className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Select a chat</h3>
            <p className="text-muted-foreground">Choose a user to start messaging</p>
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 flex flex-col h-full">
        {/* Chat Header */}
        <div className="p-4 border-b border-border bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={activeUser.avatar} />
              <AvatarFallback>{activeUser.name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{activeUser.name}</p>
              <p className="text-sm text-muted-foreground">
                {activeUser.isOnline ? 'Online' : `Last seen ${formatDistanceToNow(activeUser.lastSeen)}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={handleAudioCall}>
              <Phone className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleVideoCall}>
              <Video className="w-5 h-5" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleBlockUser}>
                  <Ban className="w-4 h-4 mr-2" />
                  {isBlocked ? 'Unblock User' : 'Block User'}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setReportDialogOpen(true)}>
                  <Flag className="w-4 h-4 mr-2" />
                  Report User
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="space-y-4">
            {messagesLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No messages yet. Start the conversation!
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
                      className={`max-w-[70%] group ${
                        isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      } rounded-2xl px-4 py-2 relative`}
                    >
                      {editingMessage === message.id ? (
                        <div className="flex items-center gap-2">
                          <Input
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="w-48"
                            autoFocus
                          />
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEditMessage(message.id)}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setEditingMessage(null);
                              setEditContent('');
                            }}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : message.deleted ? (
                        <p className="italic opacity-50">This message was deleted</p>
                      ) : (
                        <>
                          <p>{message.content}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-xs ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                              {formatDistanceToNow(message.timestamp)}
                            </span>
                            {message.edited && (
                              <span className={`text-xs ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                (edited)
                              </span>
                            )}
                            {isOwn && (
                              <CheckCheck className="w-3 h-3" />
                            )}
                          </div>
                          
                          {/* Reactions */}
                          {message.reactions && message.reactions.length > 0 && (
                            <div className="flex gap-1 mt-2">
                              {message.reactions.map((reaction, idx) => (
                                <span key={idx} className="text-sm">
                                  {reaction.emoji}
                                </span>
                              ))}
                            </div>
                          )}
                        </>
                      )}

                      {/* Message Actions */}
                      {!message.deleted && editingMessage !== message.id && (
                        <div className={`absolute ${isOwn ? 'left-0 -translate-x-full' : 'right-0 translate-x-full'} top-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1`}>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Smile className="w-4 h-4" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <EmojiPicker
                                onEmojiClick={(emojiData) => {
                                  dispatch(addReaction({ messageId: message.id, emoji: emojiData.emoji }));
                                }}
                                width={300}
                                height={400}
                              />
                            </PopoverContent>
                          </Popover>
                          
                          {isOwn && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => {
                                  setEditingMessage(message.id);
                                  setEditContent(message.content);
                                }}
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive"
                                onClick={() => handleDeleteMessage(message.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Message Input */}
        <div className="p-4 border-t border-border bg-card">
          {isBlocked ? (
            <div className="text-center py-3 bg-muted rounded-lg">
              <p className="text-muted-foreground">You have blocked this user</p>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Smile className="w-5 h-5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <EmojiPicker
                    onEmojiClick={onEmojiClick}
                    width={300}
                    height={400}
                  />
                </PopoverContent>
              </Popover>
              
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
          )}
        </div>

        {/* Report Dialog */}
        <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Report User</DialogTitle>
              <DialogDescription>
                Please provide a reason for reporting this user.
              </DialogDescription>
            </DialogHeader>
            <Input
              placeholder="Reason for reporting..."
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setReportDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleReportUser} disabled={!reportReason.trim()}>
                Report
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  };

  return (
    <div className="flex h-full pb-16 md:pb-0">
      {/* Show chat list on desktop always, on mobile only when no user selected */}
      <div className={`${userId ? 'hidden md:block' : 'block'}`}>
        <ChatList />
      </div>
      
      {/* Show chat window */}
      <div className={`${userId ? 'block' : 'hidden md:block'} flex-1`}>
        <ChatWindow />
      </div>
    </div>
  );
};

export default Chat;
