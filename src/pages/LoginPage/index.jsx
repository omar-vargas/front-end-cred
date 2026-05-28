import React, { useState } from 'react';
import GlobalLogo from '../../assets/GlobalLogo';
import { useAuth } from '../../hooks/useAuth';
import './LoginPage.css';

export default function LoginPage({ onLogin }) {
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(username, password);
    setLoading(false);
    if (result.ok) {
      onLogin();
    } else {
      setError('Usuario o contraseña incorrectos');
    }
  }

  return (
    <div id="s-login">
      {/* ── Panel izquierdo ── */}
      <div className="login-left">
        <div className="login-grid-bg" />
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />

        <div className="login-brand-logo">
          <GlobalLogo size={64} idSuffix="-login-big" />
        </div>

        <div className="login-deco-line" />

        <div className="login-tagline">
          Estima más rápido.<br /><em>Decide con datos.</em>
        </div>
        <div className="login-sub-text">
          Plataforma de estimación técnica multi-agente de Global MVM.
          Genera propuestas completas — PERT, arquitectura cloud, riesgos y captura de valor — en minutos.
        </div>

        <div className="login-chips">
          {['6 agentes de IA', 'Azure Architecture', 'Análisis de riesgos', 'Exportación Excel', 'PERT automatizado'].map((c) => (
            <span key={c} className="login-chip">{c}</span>
          ))}
        </div>
      </div>

      {/* ── Panel derecho — formulario ── */}
      <div className="login-right">
        <div className="login-form-wrap">
          <div className="lf-logo-sm">
            <GlobalLogo size={26} idSuffix="-login-sm" />
            <div className="lf-brand-txt">Global MVM</div>
          </div>

          <div className="lf-title">Bienvenido</div>
          <div className="lf-sub">Ingresa tus credenciales para continuar</div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="lf-field">
              <label className="lf-label" htmlFor="li-user">Usuario</label>
              <input
                className="lf-input"
                id="li-user"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="lf-field">
              <label className="lf-label" htmlFor="li-pass">Contraseña</label>
              <input
                className="lf-input"
                id="li-pass"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button className="lf-btn" type="submit" disabled={loading}>
              {loading ? 'Ingresando…' : 'Ingresar al sistema'}
            </button>

            {error && <div className="lf-error">{error}</div>}
          </form>

          <div className="lf-footer">
            Global MVM · Sistema de estimación v2 · Plataforma multi-agente
          </div>
        </div>
      </div>
    </div>
  );
}
