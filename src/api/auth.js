import { apiFetch } from './client';

export async function loginRequest(username, password) {
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

/** Credenciales mock para cuando el backend no está disponible */
export function mockLogin(username, password) {
  if (username === 'admin' && password === 'admin') {
    return { token: 'mock-token', user: 'admin' };
  }
  throw new Error('Credenciales incorrectas');
}
