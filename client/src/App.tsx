// Componente principal.
// Carga los trabajos desde la API y muestra el número de trabajos registrados.

import { useEffect, useState } from 'react';
import type { Trabajo } from './tipos/trabajo.ts';
import ListaTrabajos from './componentes/ListaTrabajos.tsx';

// URL de la API donde están los trabajos.
// El proxy de vite.config.ts reenvía /api a http://localhost:3001
const URL_API_TRABAJOS = '/api/trabajos';

export default function App() {
  // Estado para mostrar el mensaje de carga mientras se obtienen los trabajos.
  const [cargando, setCargando] = useState<boolean>(true);

  // Estado para el mensaje de error si la petición falla.
  const [errorMensaje, setErrorMensaje] = useState<string | null>(null);

  // Estado que guarda los trabajos cargados desde la API.
  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);

  // Al montarse el componente, carga los trabajos desde la API.
  useEffect(() => {
    fetch(URL_API_TRABAJOS)
      .then((respuesta) => {
        if (!respuesta.ok) {
          throw new Error(`Error ${respuesta.status} al pedir los trabajos`);
        }
        return respuesta.json() as Promise<Trabajo[]>;
      })
      .then((datos) => setTrabajos(datos))
      .catch((error: unknown) => {
        setErrorMensaje(error instanceof Error ? error.message : 'Error desconocido');
      })
      .finally(() => setCargando(false));
  }, []);

  // Si hubo un error, lo mostramos en rojo.
  if (errorMensaje) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-lime-50">
        <div className="text-center text-red-600">
          <h1 className="text-4xl font-bold">Error al cargar trabajos</h1>
          <p className="mt-2">{errorMensaje}</p>
        </div>
      </main>
    );
  }

  // Si aún estamos cargando, mostramos un mensaje de carga.
  if (cargando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-lime-50">
        <p className="text-xl font-semibold text-lime-900">Cargando...</p>
      </main>
    );
  }

  // Una vez cargados los datos, mostramos la tabla de trabajos usando el componente ListaTrabajos.
  return (
    <main className="flex min-h-screen items-center justify-center bg-lime-50 p-4">
      <div className="w-full max-w-4xl">
        <h1 className="text-4xl font-bold text-lime-900 mb-2">FincaTrack</h1>
        <p className="text-xl text-lime-800 mb-4">Registro de trabajos de la finca de aguacates</p>

        {/* Componente que muestra todos los trabajos en una tabla */}
        <ListaTrabajos trabajos={trabajos} />
      </div>
    </main>
  );
}