// Componente ListaTrabajos.
// Muestra una tabla con todos los trabajos registrados, usando colores verdes con Tailwind.

import type { Trabajo } from '../tipos/trabajo.ts';

/**
 * Componente para listar los trabajos de la finca en una tabla.
 * @param trabajos - Array de objetos tipo Trabajo a mostrar
 */
export default function ListaTrabajos({ trabajos }: { trabajos: Trabajo[] }) {
  // Si no hay trabajos, mostramos un mensaje vacío.
  if (trabajos.length === 0) {
    return (
      <section className="bg-lime-50 rounded-lg p-8 shadow-sm border border-lime-100">
        <p className="text-center text-lg text-lime-700">
          No hay trabajos registrados aún.
        </p>
      </section>
    );
  }

  // Tabla con todas las columnas: Fecha, Tipo, Variedad, Parcela y Descripción.
  return (
    <section className="bg-lime-50 rounded-lg shadow-sm border border-lime-100">
      <div className="px-6 py-4 border-b border-lime-200 bg-lime-100">
        <h2 className="text-xl font-bold text-lime-900">Trabajos registrados</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-lime-200">
          <thead className="bg-lime-200">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-lime-900 uppercase tracking-wider">
                Fecha
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-lime-900 uppercase tracking-wider">
                Tipo
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-lime-900 uppercase tracking-wider">
                Variedad
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-lime-900 uppercase tracking-wider">
                Parcela
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-lime-900 uppercase tracking-wider">
                Descripción
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-lime-200">
            {trabajos.map((trabajo, indice) => (
              <tr key={indice} className="hover:bg-lime-50 transition-colors duration-150">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-lime-700">
                  {trabajo.fecha}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {/* Etiqueta de tipo de trabajo con colores según el tipo */}
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      trabajo.tipo === 'riego'
                        ? 'bg-blue-100 text-blue-800' // riego: azul
                        : trabajo.tipo === 'abonado'
                        ? 'bg-amber-100 text-amber-800' // abonado: ámbar
                        : trabajo.tipo === 'poda'
                        ? 'bg-green-100 text-green-800' // poda: verde
                        : trabajo.tipo === 'tratamiento'
                        ? 'bg-orange-100 text-orange-800' // tratamiento: naranja
                        : 'bg-gray-100 text-gray-800' // default
                    }`}
                  >
                    {trabajo.tipo}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-lime-700">
                  {trabajo.variedad}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-lime-700">
                  {trabajo.parcela}
                </td>
                <td className="px-6 py-4 text-sm text-lime-600">
                  {trabajo.descripcion || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pie de tabla con resumen */}
      <div className="px-6 py-4 border-t border-lime-200 bg-lime-100 flex items-center justify-between">
        <span className="text-sm text-lime-700">
          Total: {trabajos.length} {trabajos.length === 1 ? 'trabajo' : 'trabajos'}
        </span>
      </div>
    </section>
  );
}
