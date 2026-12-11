// Componente ListaTrabajos.
// Muestra los trabajos en una tabla con etiquetas de color y botones de editar y borrar.

import type { Trabajo } from '../tipos/trabajo.ts';

interface PropsLista {
  trabajos: Trabajo[];
  onEditar: (trabajo: Trabajo) => void;
  onBorrar: (trabajo: Trabajo) => void;
  // Si es false (sin sesión iniciada) no se muestran los botones de editar y borrar.
  puedeEditar: boolean;
}

// Color de la etiqueta según el tipo de trabajo.
// Record obliga a que estén los cuatro tipos: si falta uno, TypeScript da error.
const COLORES_TIPO: Record<Trabajo['tipo'], string> = {
  riego: 'bg-blue-100 text-blue-800',
  abonado: 'bg-amber-100 text-amber-800',
  poda: 'bg-green-100 text-green-800',
  tratamiento: 'bg-orange-100 text-orange-800',
};

const COLUMNAS = ['Fecha', 'Tipo', 'Variedad', 'Parcela', 'Descripción'];

export default function ListaTrabajos({ trabajos, onEditar, onBorrar, puedeEditar }: PropsLista) {
  const columnas = puedeEditar ? [...COLUMNAS, 'Acciones'] : COLUMNAS;

  return (
    <div className="overflow-hidden rounded-lg bg-lime-100 shadow-sm">
      <h2 className="px-6 py-4 text-xl font-bold text-lime-900">Trabajos registrados</h2>

      {trabajos.length === 0 ? (
        <p className="bg-white px-6 py-8 text-center text-lime-700">No hay trabajos con estos filtros.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-lime-200">
              <tr>
                {columnas.map((columna) => (
                  <th
                    key={columna}
                    className="px-6 py-3 text-left text-xs font-semibold uppercase text-lime-900"
                  >
                    {columna}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-lime-100 bg-white">
              {trabajos.map((trabajo) => (
                <tr key={trabajo.id} className="hover:bg-lime-50">
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-lime-700">{trabajo.fecha}</td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${COLORES_TIPO[trabajo.tipo]}`}
                    >
                      {trabajo.tipo}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-lime-700">{trabajo.variedad}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-lime-700">{trabajo.parcela}</td>
                  <td className="px-6 py-4 text-sm text-lime-700">{trabajo.descripcion}</td>
                  {puedeEditar && (
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <button
                        type="button"
                        onClick={() => onEditar(trabajo)}
                        className="mr-3 font-semibold text-lime-700 hover:underline"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => onBorrar(trabajo)}
                        className="font-semibold text-red-600 hover:underline"
                      >
                        Borrar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="px-6 py-4 text-sm text-lime-800">Total: {trabajos.length} trabajos</p>
    </div>
  );
}
