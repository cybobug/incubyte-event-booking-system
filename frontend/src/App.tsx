import { useCallback, useEffect, useRef, useState } from 'react';
import { Navbar, type AppView } from './components/Navbar';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { useAuth } from './context/useAuth';
import { AdminStudioPage } from './pages/AdminStudioPage';
import { EventsDashboardPage } from './pages/EventsDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { RegisterPage } from './pages/RegisterPage';

const VIEW_TO_PATH: Record<AppView, string> = {
  events: '/',
  bookings: '/bookings',
  admin: '/admin',
};

function pathToView(pathname: string): AppView {
  if (pathname.startsWith('/bookings')) return 'bookings';
  if (pathname.startsWith('/admin')) return 'admin';
  return 'events';
}

function AuthenticatedShell() {
  const { isAdmin } = useAuth();
  const [activeView, setActiveView] = useState<AppView>(() =>
    pathToView(window.location.pathname),
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const nextToastId = useRef(1);

  useEffect(() => {
    const handlePopState = () => {
      setActiveView(pathToView(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((view: AppView) => {
    setActiveView(view);
    const targetPath = VIEW_TO_PATH[view];
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (type: 'success' | 'error', text: string) => {
      const id = nextToastId.current++;
      setToasts((prev) => [...prev, { id, type, text }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast],
  );

  const resolvedView: AppView =
    activeView === 'admin' && !isAdmin ? 'events' : activeView;

  return (
    <div className="min-h-screen bg-slate-50 transition-colors duration-200 dark:bg-slate-950">
      <Navbar activeView={resolvedView} onNavigate={navigate} />
      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        {resolvedView === 'events' && <EventsDashboardPage onNotify={notify} />}
        {resolvedView === 'bookings' && <MyBookingsPage onNotify={notify} />}
        {resolvedView === 'admin' && <AdminStudioPage onNotify={notify} />}
      </main>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

function AuthGate() {
  const { isAuthenticated } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  if (isAuthenticated) {
    return <AuthenticatedShell />;
  }

  return authMode === 'login' ? (
    <LoginPage onSwitchToRegister={() => setAuthMode('register')} />
  ) : (
    <RegisterPage onSwitchToLogin={() => setAuthMode('login')} />
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
