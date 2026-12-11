// Componente FormularioLogin.
// Pide usuario y contraseña, llama a POST /api/login y devuelve el token al componente padre.

import { useState, type FormEvent } from 'react';
import { URL_API_LOGIN } from '../api';

interface PropsLogin {
  onLogin: (token: string) => void;
}

export default function FormularioLogin({ onLogin }: PropsLogin) {
  const [usuario, setUsuario] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [enviando, setEnviando] = useState<boolean>(false);
  const [errorMensaje, setErrorMensaje] = useState<string | null>(null);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);
    setErrorMensaje(null);

    try {
      const respuesta = await fetch(URL_API_LOGIN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario, password }),
      });
      const datos = (await respuesta.json()) as { token?: string; error?: string };

      if (!respuesta.ok || !datos.token) {
        throw new Error(datos.error ?? `Error ${respuesta.status}`);
      }
      // Borramos la contraseña de la memoria del componente en cuanto ya no hace falta.
      setPassword('');
      onLogin(datos.token);
    } catch (error: unknown) {
      setErrorMensaje(error instanceof Error ? error.message : 'Error desconocido');
    } finally {
      setEnviando(false);
    }
  }

  const claseCampo =
    'mt-1 w-full rounded-md border border-lime-300 bg-white px-3 py-2 text-sm text-lime-900 focus:border-lime-500 focus:outline-none';

  return (
    <form onSubmit={manejarEnvio} className="mb-6 rounded-lg bg-lime-100 p-6 shadow-sm">
      <h2 className="mb-1 text-xl font-bold text-lime-900">Iniciar sesión</h2>
      <p className="mb-4 text-sm text-lime-700">Inicia sesión para añadir, editar o borrar trabajos.</p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="text-sm text-lime-800">
          Usuario
          <input
            type="text"
            autoComplete="username"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            maxLength={100}
            required
            className={claseCampo}
          />
        </label>
        <label className="text-sm text-lime-800">
          Contraseña
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={200}
            required
            className={claseCampo}
          />
        </label>
      </div>

      {errorMensaje && <p className="mt-3 text-sm text-red-600">{errorMensaje}</p>}

      <button
        type="submit"
        disabled={enviando}
        className="mt-4 rounded-md bg-lime-700 px-4 py-2 text-sm font-semibold text-white hover:bg-lime-800 disabled:opacity-50"
      >
        {enviando ? 'Entrando...' : 'Entrar'}
      </button>
    </form>
  );
}
