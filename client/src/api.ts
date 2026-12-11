// Direcciones de la API y gestión del token de sesión.
// En local VITE_API_URL no existe, queda vacía y el proxy de Vite reenvía /api a localhost:3001.
// En Vercel se rellena con la variable de entorno VITE_API_URL (la URL del servidor desplegado).

const BASE = import.meta.env.VITE_API_URL ?? '';

export const URL_API_TRABAJOS = `${BASE}/api/trabajos`;
export const URL_API_LOGIN = `${BASE}/api/login`;
export const URL_API_PARCELAS = `${BASE}/api/parcelas`;

const CLAVE_TOKEN = 'fincatrack_token';

// El token se guarda en sessionStorage: se borra solo al cerrar la pestaña.
export function leerToken(): string | null {
  try {
    return sessionStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
}

export function guardarToken(token: string): void {
  try {
    sessionStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    // Si el navegador no deja guardar, la sesión dura hasta recargar la página.
  }
}

export function borrarToken(): void {
  try {
    sessionStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // Nada que borrar.
  }
}

/** Cabeceras para peticiones que necesitan sesión iniciada. */
export function cabecerasConToken(token: string): HeadersInit {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}
