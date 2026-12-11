// Componente principal de FincaTrack.
// Carga los trabajos, gestiona crear/editar/borrar, filtros y resumen del mes.

import { useEffect, useState } from 'react';
import type { Trabajo } from './tipos/trabajo.ts';
import { URL_API_TRABAJOS } from './api.ts';
import ListaTrabajos from './componentes/ListaTrabajos.tsx';
import FormularioTrabajo from './componentes/FormularioTrabajo.tsx';

const TIPOS: Trabajo['tipo'][] = ['riego', 'abonado', 'poda', 'tratamiento'];
const VARIEDADES: Trabajo['variedad'][] = ['Hass', 'Bacon'];

// Clases de Tailwind para los desplegables de los filtros.
const CLASE_SELECT =
  'ml-2 mt-1 rounded-md border border-lime-300 bg-white px-3 py-2 text-sm text-lime-900 focus:outline-none';

export default function App() {
  const [cargando, setCargando] = useState<boolean>(true);
  const [errorMensaje, setErrorMensaje] = useState<string | null>(null);
  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);

  // Trabajo que se está editando (null = formulario en modo crear).
  const [trabajoEnEdicion, setTrabajoEnEdicion] = useState<Trabajo | null>(null);

  // Filtros de la tabla.
  const [filtroTipo, setFiltroTipo] = useState<Trabajo['tipo'] | 'todos'>('todos');
  const [filtroVariedad, setFiltroVariedad] = useState<Trabajo['variedad'] | 'todas'>('todas');

  // Carga inicial de los trabajos desde la API.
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

  // Cuando el formulario guarda: si ya existía lo sustituimos, si es nuevo lo añadimos arriba.
  function manejarGuardado(guardado: Trabajo) {
    setTrabajos((anteriores) => {
      const existe = anteriores.some((t) => t.id === guardado.id);
      return existe
        ? anteriores.map((t) => (t.id === guardado.id ? guardado : t))
        : [guardado, ...anteriores];
    });
    setTrabajoEnEdicion(null);
  }

  // Borra un trabajo en la API y lo quita de la lista.
  async function borrarTrabajo(trabajo: Trabajo) {
    if (!window.confirm(`¿Borrar el trabajo "${trabajo.descripcion}"?`)) return;

    const respuesta = await fetch(`${URL_API_TRABAJOS}/${trabajo.id}`, { method: 'DELETE' });
    if (!respuesta.ok) {
      window.alert(`Error ${respuesta.status} al borrar el trabajo`);
      return;
    }
    setTrabajos((anteriores) => anteriores.filter((t) => t.id !== trabajo.id));
    if (trabajoEnEdicion?.id === trabajo.id) setTrabajoEnEdicion(null);
  }

  // Trabajos que cumplen los filtros elegidos.
  const trabajosFiltrados = trabajos.filter(
    (t) =>
      (filtroTipo === 'todos' || t.tipo === filtroTipo) &&
      (filtroVariedad === 'todas' || t.variedad === filtroVariedad),
  );

  // Resumen: trabajos del mes actual (AAAA-MM).
  const mesActual = new Date().toISOString().slice(0, 7);
  const trabajosDelMes = trabajos.filter((t) => t.fecha.startsWith(mesActual));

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

  if (cargando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-lime-50">
        <p className="text-xl font-semibold text-lime-900">Cargando...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen justify-center bg-lime-50 p-4">
      <div className="w-full max-w-5xl py-10">
        <h1 className="mb-2 text-4xl font-bold text-lime-900">FincaTrack</h1>
        <p className="mb-6 text-xl text-lime-800">Registro de trabajos de la finca de aguacates</p>

        <section className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {TIPOS.map((tipo) => (
            <div key={tipo} className="rounded-lg bg-white p-4 text-center shadow-sm">
              <p className="text-3xl font-bold text-lime-800">
                {trabajosDelMes.filter((t) => t.tipo === tipo).length}
              </p>
              <p className="text-sm capitalize text-lime-700">{tipo} este mes</p>
            </div>
          ))}
        </section>

        <FormularioTrabajo
          key={trabajoEnEdicion?.id ?? 'nuevo'}
          trabajoInicial={trabajoEnEdicion}
          onGuardado={manejarGuardado}
          onCancelar={() => setTrabajoEnEdicion(null)}
        />

        <section className="mb-4 flex flex-wrap gap-4">
          <label className="text-sm text-lime-800">
            Tipo
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value as Trabajo['tipo'] | 'todos')}
              className={CLASE_SELECT}
            >
              <option value="todos">Todos</option>
              {TIPOS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>

          <label className="text-sm text-lime-800">
            Variedad
            <select
              value={filtroVariedad}
              onChange={(e) => setFiltroVariedad(e.target.value as Trabajo['variedad'] | 'todas')}
              className={CLASE_SELECT}
            >
              <option value="todas">Todas</option>
              {VARIEDADES.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </label>
        </section>

        <ListaTrabajos
          trabajos={trabajosFiltrados}
          onEditar={(trabajo) => setTrabajoEnEdicion(trabajo)}
          onBorrar={borrarTrabajo}
        />
      </div>
    </main>
  );
}