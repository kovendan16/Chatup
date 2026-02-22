import { NavLink } from 'react-router-dom';
import { MessageSquare, Shuffle, User } from 'lucide-react';
import { useAppSelector } from '@/hooks/redux';
import { Badge } from '@/components/ui/badge';

const MobileNav = () => {
  const { unreadCount } = useAppSelector((state) => state.notification);

  const navItems = [
    { to: '/chat', icon: MessageSquare, label: 'Chats' },
    { to: '/random-chat', icon: Shuffle, label: 'Random' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
      <nav className="flex justify-around items-center h-16">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 h-full transition-colors ${
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground'
              }`
            }
          >
            <div className="relative">
              <item.icon className="w-6 h-6" />
              {item.to === '/chat' && unreadCount > 0 && (
                <Badge 
                  variant="destructive" 
                  className="absolute -top-2 -right-2 w-5 h-5 p-0 flex items-center justify-center text-xs"
                >
                  {unreadCount}
                </Badge>
              )}
            </div>
            <span className="text-xs mt-1">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default MobileNav;
