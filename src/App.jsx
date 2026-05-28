import React, { useState } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import Topbar from './components/layout/Topbar';
import LoginPage from './pages/LoginPage';
import ListPage from './pages/ListPage';
import WizardPage from './pages/WizardPage';
import './styles/global.css';
import './styles/buttons.css';
import './styles/badges.css';

function AppRoutes() {
  const { user } = useAuth();
  const [screen, setScreen] = useState('login');

  /* Redirigir a login si el usuario hace logout */
  React.useEffect(() => {
    if (!user && screen !== 'login') setScreen('login');
  }, [user, screen]);

  return (
    <>
      <Topbar />
      {screen === 'login' && (
        <LoginPage onLogin={() => setScreen('list')} />
      )}
      {screen === 'list' && (
        <ListPage onNewEstimacion={() => setScreen('wizard')} />
      )}
      {screen === 'wizard' && (
        <WizardPage
          onCancel={() => setScreen('list')}
          onFinish={() => setScreen('list')}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
