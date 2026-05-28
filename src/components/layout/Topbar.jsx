import React from 'react';
import GlobalLogo from '../../assets/GlobalLogo';
import { useAuth } from '../../hooks/useAuth';
import './Topbar.css';

export default function Topbar() {
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <div className="topbar-logo">
        <GlobalLogo size={32} idSuffix="-topbar" />
        <div className="topbar-wordmark">Global MVM</div>
        <div className="topbar-pill">Estimaciones</div>
      </div>

      {user && (
        <div className="topbar-user">
          <span className="topbar-username">{user}</span>
          <span className="dot-online" aria-label="En línea" />
          <button className="topbar-logout" onClick={logout}>
            Cerrar sesión
          </button>
        </div>
      )}
    </header>
  );
}
