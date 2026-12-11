import { useState } from 'react';
import { Navbar, type AppView } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

function AuthenticatedShell() {
  const { isAdmin, user } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('events');

  const resolvedView: AppView =
    activeView === 'admin' && !isAdmin ? 'events' : activeView;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar activeView={resolvedView} onNavigate={setActiveView} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">
            {resolvedView === 'events' && 'Upcoming Events'}
            {resolvedView === 'bookings' && 'My Bookings'}
            {resolvedView === 'admin' && 'Admin Studio'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Signed in as <span className="font-medium">{user?.email}</span> (
            {user?.role}).
          </p>
        </div>
      </main>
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
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}

export default App;
