import React, { createContext, useState, useCallback } from 'react';
import { loginRequest, mockLogin } from '../api/auth';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]   = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  const login = useCallback(async (username, password) => {
    try {
      const data = await loginRequest(username, password);
      const t = data.token || data.access_token;
      localStorage.setItem('token', t);
      setToken(t);
      setUser(data.user || username);
      return { ok: true };
    } catch {
      /* Backend no disponible — usar mock */
      try {
        const data = mockLogin(username, password);
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e.message };
      }
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
