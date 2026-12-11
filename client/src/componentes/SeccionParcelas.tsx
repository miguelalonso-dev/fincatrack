// Componente SeccionParcelas.
// Muestra las parcelas de la finca con su variedad, árboles y número de trabajos.
// Con la sesión iniciada permite añadir parcelas y borrar las que no tienen trabajos.

import { useState, type FormEvent } from 'react';
import type { Parcela, Trabajo } from '../tipos/trabajo.ts';
import { URL_API_PARCELAS, cabecerasConToken } from '../api';

interface PropsParcelas {
  parcelas: Parcela[];
  trabajos: Trabajo[];
  // Token de la sesión (null = solo lectura).
  token: string | null;
  onCreada: (parcela: Parcela) => void;
  onBorrada: (id: string) => void;
  onSesionCaducada: () => void;
}

const VARIEDADES: Parcela['variedad'][] = ['Hass', 'Bacon'];

const CLASE_CAMPO =
  'mt-1 w-full rounded-md border border-lime-300 bg-white px-3 py-2 text-sm text-lime-900 focus:border-lime-500 focus:outline-none';

export default function SeccionParcelas({
  parcelas,
  trabajos,
  token,
  onCreada,
  onBorrada,
  onSesionCaducada,
}: PropsParcelas) {
  const [nombre, setNombre] = useState<string>('');
  const [variedad, setVariedad] = useState<Parcela['variedad']>('Hass');
  const [numArboles, setNumArboles] = useState<string>('0');
  const [errorMensaje, setErrorMensaje] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<boolean>(false);

  /** Lee el mensaje de error que devuelve la API. */
  async function leerError(respuesta: Response): Promise<string> {
    const datos = (await respuesta.json().catch(() => ({}))) as { detalles?: string[]; error?: string };
    return datos.detalles?.join('. ') ?? datos.error ?? `Error ${respuesta.status}`;
  }

  async function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!token) return;
    if (nombre.trim() === '') {
      setErrorMensaje('Escribe el nombre de la parcela.');
      return;
    }
    setEnviando(true);
    setErrorMensaje(null);
    try {
      const respuesta = await fetch(URL_API_PARCELAS, {
        method: 'POST',
        headers: cabecerasConToken(token),
        body: JSON.stringify({ nombre: nombre.trim(), variedad, numArboles: Number(numArboles) }),
      });
      if (respuesta.status === 401) {
        onSesionCaducada();
        return;
      }
      if (!respuesta.ok) throw new Error(await leerError(respuesta));
      onCreada((await respuesta.json()) as Parcela);
      setNombre('');
      setNumArboles('0');
    } catch (error: unknown) {
      setErrorMensaje(error instanceof Error ? error.message : 'Error desconocido');
    } finally {
      setEnviando(false);
    }
  }

  async function borrar(parcela: Parcela) {
    if (!token) return;
    if (!window.confirm(`¿Borrar la parcela "${parcela.nombre}"?`)) return;
    const respuesta = await fetch(`${URL_API_PARCELAS}/${parcela.id}`, {
      method: 'DELETE',
      headers: cabecerasConToken(token),
    });
    if (respuesta.status === 401) {
      onSesionCaducada();
      return;
    }
    if (!respuesta.ok) {
      setErrorMensaje(await leerError(respuesta));
      return;
    }
    setErrorMensaje(null);
    onBorrada(parcela.id);
  }

  return (
    <section className="mb-6 rounded-lg bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-bold text-lime-900">Parcelas</h2>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        {parcelas.map((parcela) => {
          const numTrabajos = trabajos.filter((t) => t.parcelaId === parcela.id).length;
          return (
            <li key={parcela.id} className="rounded-md border border-lime-200 bg-lime-50 p-3">
              <p className="font-semibold text-lime-900">{parcela.nombre}</p>
              <p className="text-sm text-lime-700">
                {parcela.variedad} · {parcela.numArboles} árboles
              </p>
              <p className="text-sm text-lime-700">
                {numTrabajos} {numTrabajos === 1 ? 'trabajo' : 'trabajos'}
              </p>
              {token && numTrabajos === 0 && (
                <button
                  type="button"
                  onClick={() => borrar(parcela)}
                  className="mt-2 text-sm font-semibold text-red-600 hover:underline"
                >
                  Borrar
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {token && (
        <form onSubmit={crear} className="mt-4 grid grid-cols-1 items-end gap-4 md:grid-cols-4">
          <label className="text-sm text-lime-800">
            Nombre
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={50}
              placeholder="Bancal 5"
              className={CLASE_CAMPO}
            />
          </label>
          <label className="text-sm text-lime-800">
            Variedad
            <select
              value={variedad}
              onChange={(e) => setVariedad(e.target.value as Parcela['variedad'])}
              className={CLASE_CAMPO}
            >
              {VARIEDADES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-lime-800">
            Árboles
            <input
              type="number"
              min={0}
              max={10000}
              value={numArboles}
              onChange={(e) => setNumArboles(e.target.value)}
              className={CLASE_CAMPO}
            />
          </label>
          <button
            type="submit"
            disabled={enviando}
            className="rounded-md bg-lime-700 px-4 py-2 text-sm font-semibold text-white hover:bg-lime-800 disabled:opacity-50"
          >
            {enviando ? 'Guardando...' : 'Añadir parcela'}
          </button>
        </form>
      )}

      {errorMensaje && <p className="mt-3 text-sm text-red-600">{errorMensaje}</p>}
    </section>
  );
}
