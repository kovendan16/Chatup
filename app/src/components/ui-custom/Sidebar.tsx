import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  MessageSquare, 
  Shuffle, 
  User, 
  LogOut, 
  Moon, 
  Sun,
  Search,
  Plus
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { logout } from '@/redux/slices/authSlice';
import { useThemeContext } from './ThemeProvider';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const Sidebar = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { unreadCount } = useAppSelector((state) => state.notification);
  const { theme, toggleTheme } = useThemeContext();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = () => {
    dispatch(logout());
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const navItems = [
    { to: '/chat', icon: MessageSquare, label: 'Chats' },
    { to: '/random-chat', icon: Shuffle, label: 'Random Chat' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="w-20 lg:w-64 h-full bg-card border-r border-border flex flex-col">
      {/* Logo */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-center lg:justify-start gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="hidden lg:block text-xl font-bold">Text Me Up</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-3 rounded-xl transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-accent text-muted-foreground hover:text-foreground'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="hidden lg:block font-medium">{item.label}</span>
            {item.to === '/chat' && unreadCount > 0 && (
              <Badge variant="destructive" className="hidden lg:flex ml-auto">
                {unreadCount}
              </Badge>
            )}
          </NavLink>
        ))}

        {/* Create Group Button */}
        <Dialog>
          <DialogTrigger asChild>
            <button className="w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-colors hover:bg-accent text-muted-foreground hover:text-foreground">
              <Plus className="w-5 h-5" />
              <span className="hidden lg:block font-medium">New Group</span>
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Group</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <Input placeholder="Group name" />
              <Input placeholder="Description (optional)" />
              <Button className="w-full">Create Group</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Search */}
        <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
          <DialogTrigger asChild>
            <button className="w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-colors hover:bg-accent text-muted-foreground hover:text-foreground">
              <Search className="w-5 h-5" />
              <span className="hidden lg:block font-medium">Search</span>
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Search</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <Input 
                placeholder="Search users, messages, groups..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="max-h-80 overflow-y-auto">
                {searchQuery ? (
                  <div className="text-center text-muted-foreground py-8">
                    Search functionality coming soon...
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    Type to search
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </nav>

      {/* Bottom Actions */}
      <div className="p-3 border-t border-border space-y-2">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-colors hover:bg-accent text-muted-foreground hover:text-foreground"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          <span className="hidden lg:block font-medium">
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </span>
        </button>

        {/* User Profile */}
        <NavLink
          to="/profile"
          className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-accent"
        >
          <Avatar className="w-8 h-8">
            <AvatarImage src={user?.avatar} />
            <AvatarFallback>{user?.name?.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="hidden lg:block flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
        </NavLink>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-colors hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
        >
          <LogOut className="w-5 h-5" />
          <span className="hidden lg:block font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
