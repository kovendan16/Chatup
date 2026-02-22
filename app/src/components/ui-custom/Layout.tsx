import { Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { fetchNotifications, fetchUnreadCount } from '@/redux/slices/notificationSlice';
import { checkIncomingCalls } from '@/redux/slices/callSlice';
import Sidebar from '@/components/ui-custom/Sidebar';
import MobileNav from '@/components/ui-custom/MobileNav';
import IncomingCallModal from '@/components/call/IncomingCallModal';

const Layout = () => {
  const dispatch = useAppDispatch();
  const { incomingCall } = useAppSelector((state) => state.call);
  const { user } = useAppSelector((state) => state.auth);

  // Poll for notifications and incoming calls
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      dispatch(fetchUnreadCount());
      dispatch(checkIncomingCalls());
    }, 3000);

    // Initial fetch
    dispatch(fetchNotifications());
    dispatch(fetchUnreadCount());

    return () => clearInterval(interval);
  }, [dispatch, user]);

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>

      {/* Mobile Navigation */}
      <div className="md:hidden">
        <MobileNav />
      </div>

      {/* Incoming Call Modal */}
      {incomingCall && <IncomingCallModal />}
    </div>
  );
};

export default Layout;
