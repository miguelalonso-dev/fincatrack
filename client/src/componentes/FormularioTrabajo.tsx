// Componente FormularioTrabajo.
// Sirve para crear un trabajo nuevo (POST) o editar uno existente (PUT).

import { useState, type FormEvent } from 'react';
import type { Parcela, Trabajo } from '../tipos/trabajo.ts';
import { URL_API_TRABAJOS, cabecerasConToken } from '../api';

interface PropsFormulario {
  // Si llega un trabajo, el formulario está en modo edición; si es null, en modo crear.
  trabajoInicial: Trabajo | null;
  // Se llama con el trabajo guardado que devuelve la API.
  onGuardado: (trabajo: Trabajo) => void;
  // Se llama al pulsar "Cancelar" en modo edición.
  onCancelar: () => void;
  // Token de la sesión, necesario para que la API acepte crear o editar.
  token: string;
  // Se llama si la API responde que la sesión no es válida (401).
  onSesionCaducada: () => void;
  // Parcelas de la finca para el desplegable (vienen de /api/parcelas).
  parcelas: Parcela[];
}

// Opciones de los desplegables, tipadas a partir del tipo Trabajo.
const TIPOS: Trabajo['tipo'][] = ['riego', 'abonado', 'poda', 'tratamiento'];

// Fecha de hoy en formato AAAA-MM-DD.
function fechaDeHoy(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function FormularioTrabajo({
  trabajoInicial,
  onGuardado,
  onCancelar,
  token,
  onSesionCaducada,
  parcelas,
}: PropsFormulario) {
  const editando = trabajoInicial !== null;

  // Un estado por campo. Si estamos editando, se rellenan con los datos del trabajo.
  const [fecha, setFecha] = useState<string>(trabajoInicial?.fecha ?? fechaDeHoy());
  const [tipo, setTipo] = useState<Trabajo['tipo']>(trabajoInicial?.tipo ?? 'riego');
  // Se guarda el id de la parcela: la variedad ya va con la parcela.
  const [parcelaId, setParcelaId] = useState<string>(trabajoInicial?.parcelaId ?? parcelas[0]?.id ?? '');
  const [descripcion, setDescripcion] = useState<string>(trabajoInicial?.descripcion ?? '');

  const [enviando, setEnviando] = useState<boolean>(false);
  const [errorMensaje, setErrorMensaje] = useState<string | null>(null);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    // Evita que el navegador recargue la página.
    evento.preventDefault();

    // Validación sencilla antes de llamar a la API.
    if (parcelaId === '' || descripcion.trim() === '') {
      setErrorMensaje('Elige una parcela y rellena la descripción.');
      return;
    }

    setEnviando(true);
    setErrorMensaje(null);

    try {
      // Si editamos usamos PUT /api/trabajos/:id; si creamos, POST /api/trabajos.
      const url = editando ? `${URL_API_TRABAJOS}/${trabajoInicial.id}` : URL_API_TRABAJOS;
      const respuesta = await fetch(url, {
        method: editando ? 'PUT' : 'POST',
        headers: cabecerasConToken(token),
        body: JSON.stringify({
          fecha,
          tipo,
          parcelaId,
          descripcion: descripcion.trim(),
        }),
      });

      if (respuesta.status === 401) {
        onSesionCaducada();
        return;
      }
      if (!respuesta.ok) {
        const datos = (await respuesta.json().catch(() => ({}))) as { detalles?: string[]; error?: string };
        throw new Error(
          datos.detalles?.join('. ') ?? datos.error ?? `Error ${respuesta.status} al guardar el trabajo`,
        );
      }

      const trabajoGuardado = (await respuesta.json()) as Trabajo;
      onGuardado(trabajoGuardado);

      // En modo crear limpiamos los campos de texto para el siguiente trabajo.
      if (!editando) {
        setDescripcion('');
      }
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
      <h2 className="mb-4 text-xl font-bold text-lime-900">
        {editando ? 'Editar trabajo' : 'Nuevo trabajo'}
      </h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <label className="text-sm text-lime-800">
          Fecha
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className={claseCampo}
          />
        </label>

        <label className="text-sm text-lime-800">
          Tipo
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as Trabajo['tipo'])}
            className={claseCampo}
          >
            {TIPOS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm text-lime-800 md:col-span-2">
          Parcela
          <select value={parcelaId} onChange={(e) => setParcelaId(e.target.value)} className={claseCampo}>
            {parcelas.length === 0 && <option value="">No hay parcelas: crea una primero</option>}
            {parcelas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} · {p.variedad}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="mt-4 block text-sm text-lime-800">
        Descripción
        <input
          type="text"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          maxLength={300}
          placeholder="Riego por goteo, 2 horas"
          className={claseCampo}
        />
      </label>

      {errorMensaje && <p className="mt-3 text-sm text-red-600">{errorMensaje}</p>}

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="rounded-md bg-lime-700 px-4 py-2 text-sm font-semibold text-white hover:bg-lime-800 disabled:opacity-50"
        >
          {enviando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Añadir trabajo'}
        </button>

        {editando && (
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-md border border-lime-700 px-4 py-2 text-sm font-semibold text-lime-800 hover:bg-lime-200"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
