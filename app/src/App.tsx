import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@/redux/store';
import { ThemeProvider } from '@/components/ui-custom/ThemeProvider';
import { Toaster } from '@/components/ui/sonner';

// Pages
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import Chat from '@/pages/Chat';
import Profile from '@/pages/Profile';
import VideoCall from '@/pages/VideoCall';
import RandomChat from '@/pages/RandomChat';
import PrivateRoom from '@/pages/PrivateRoom';

// Components
import ProtectedRoute from '@/components/ui-custom/ProtectedRoute';
import Layout from '@/components/ui-custom/Layout';

function App() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Navigate to="/chat" replace />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/chat/:userId" element={<Chat />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/call/:callId" element={<VideoCall />} />
                <Route path="/random-chat" element={<RandomChat />} />
                <Route path="/room/:roomId" element={<PrivateRoom />} />
              </Route>
            </Route>
            
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
        <Toaster position="top-right" richColors />
      </ThemeProvider>
    </Provider>
  );
}

export default App;
