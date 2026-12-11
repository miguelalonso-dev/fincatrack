// Dirección de la API de trabajos.
// En local VITE_API_URL no existe, queda vacía y el proxy de Vite reenvía /api a localhost:3001.
// En Vercel se rellena con la variable de entorno VITE_API_URL (la URL del servidor desplegado).
export const URL_API_TRABAJOS = `${import.meta.env.VITE_API_URL ?? ''}/api/trabajos`;