// Componente principal de FincaTrack.
// Carga los trabajos y las parcelas, gestiona el login, crear/editar/borrar, filtros y resumen del mes.

import { useEffect, useState } from 'react';
import type { Parcela, Trabajo } from './tipos/trabajo.ts';
import { URL_API_PARCELAS, URL_API_TRABAJOS, borrarToken, cabecerasConToken, guardarToken, leerToken } from './api';
import ListaTrabajos from './componentes/ListaTrabajos';
import FormularioTrabajo from './componentes/FormularioTrabajo';
import FormularioLogin from './componentes/FormularioLogin';
import SeccionParcelas from './componentes/SeccionParcelas';

const TIPOS: Trabajo['tipo'][] = ['riego', 'abonado', 'poda', 'tratamiento'];
const VARIEDADES: Trabajo['variedad'][] = ['Hass', 'Bacon'];

// Clases de Tailwind para los desplegables de los filtros.
const CLASE_SELECT =
  'ml-2 mt-1 rounded-md border border-lime-300 bg-white px-3 py-2 text-sm text-lime-900 focus:outline-none';

export default function App() {
  const [cargando, setCargando] = useState<boolean>(true);
  const [errorMensaje, setErrorMensaje] = useState<string | null>(null);
  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);
  const [parcelas, setParcelas] = useState<Parcela[]>([]);

  // Token de la sesión (null = no hay sesión iniciada). Se recupera si la pestaña sigue abierta.
  const [token, setToken] = useState<string | null>(() => leerToken());

  // Trabajo que se está editando (null = formulario en modo crear).
  const [trabajoEnEdicion, setTrabajoEnEdicion] = useState<Trabajo | null>(null);

  // Filtros de la tabla.
  const [filtroTipo, setFiltroTipo] = useState<Trabajo['tipo'] | 'todos'>('todos');
  const [filtroVariedad, setFiltroVariedad] = useState<Trabajo['variedad'] | 'todas'>('todas');
  const [filtroParcela, setFiltroParcela] = useState<string>('todas');

  // Carga inicial de los trabajos y las parcelas desde la API (las dos peticiones a la vez).
  useEffect(() => {
    async function pedir<T>(url: string, que: string): Promise<T> {
      const respuesta = await fetch(url);
      if (!respuesta.ok) throw new Error(`Error ${respuesta.status} al pedir ${que}`);
      return respuesta.json() as Promise<T>;
    }
    Promise.all([pedir<Trabajo[]>(URL_API_TRABAJOS, 'los trabajos'), pedir<Parcela[]>(URL_API_PARCELAS, 'las parcelas')])
      .then(([datosTrabajos, datosParcelas]) => {
        setTrabajos(datosTrabajos);
        setParcelas(datosParcelas);
      })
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

  // Guarda el token al iniciar sesión.
  function manejarLogin(nuevoToken: string) {
    guardarToken(nuevoToken);
    setToken(nuevoToken);
  }

  // Cierra la sesión (también se usa si la API dice que el token ha caducado).
  function cerrarSesion() {
    borrarToken();
    setToken(null);
    setTrabajoEnEdicion(null);
  }

  // Avisa y cierra la sesión cuando la API responde 401.
  function sesionCaducada() {
    window.alert('Tu sesión ha caducado. Vuelve a iniciar sesión.');
    cerrarSesion();
  }

  // Borra un trabajo en la API y lo quita de la lista.
  async function borrarTrabajo(trabajo: Trabajo) {
    if (!token) return;
    if (!window.confirm(`¿Borrar el trabajo "${trabajo.descripcion}"?`)) return;

    const respuesta = await fetch(`${URL_API_TRABAJOS}/${trabajo.id}`, {
      method: 'DELETE',
      headers: cabecerasConToken(token),
    });
    if (respuesta.status === 401) {
      window.alert('Tu sesión ha caducado. Vuelve a iniciar sesión.');
      cerrarSesion();
      return;
    }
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
      (filtroVariedad === 'todas' || t.variedad === filtroVariedad) &&
      (filtroParcela === 'todas' || t.parcelaId === filtroParcela),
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
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="mb-2 text-4xl font-bold text-lime-900">FincaTrack</h1>
            <p className="text-xl text-lime-800">Registro de trabajos de la finca de aguacates</p>
          </div>
          {token && (
            <button
              type="button"
              onClick={cerrarSesion}
              className="rounded-md border border-lime-700 px-4 py-2 text-sm font-semibold text-lime-800 hover:bg-lime-200"
            >
              Cerrar sesión
            </button>
          )}
        </header>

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

        {token ? (
          <FormularioTrabajo
            key={trabajoEnEdicion?.id ?? 'nuevo'}
            trabajoInicial={trabajoEnEdicion}
            onGuardado={manejarGuardado}
            onCancelar={() => setTrabajoEnEdicion(null)}
            token={token}
            onSesionCaducada={sesionCaducada}
            parcelas={parcelas}
          />
        ) : (
          <FormularioLogin onLogin={manejarLogin} />
        )}

        <SeccionParcelas
          parcelas={parcelas}
          trabajos={trabajos}
          token={token}
          onCreada={(nueva) =>
            setParcelas((anteriores) => [...anteriores, nueva].sort((a, b) => a.nombre.localeCompare(b.nombre)))
          }
          onBorrada={(id) => {
            setParcelas((anteriores) => anteriores.filter((p) => p.id !== id));
            if (filtroParcela === id) setFiltroParcela('todas');
          }}
          onSesionCaducada={sesionCaducada}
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
                <option key={t} value={t}>
                  {t}
                </option>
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
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm text-lime-800">
            Parcela
            <select value={filtroParcela} onChange={(e) => setFiltroParcela(e.target.value)} className={CLASE_SELECT}>
              <option value="todas">Todas</option>
              {parcelas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>
        </section>

        <ListaTrabajos
          trabajos={trabajosFiltrados}
          onEditar={(trabajo) => setTrabajoEnEdicion(trabajo)}
          onBorrar={borrarTrabajo}
          puedeEditar={token !== null}
        />
      </div>
    </main>
  );
}
