// Almacén en memoria de los trabajos.
// Los datos se pierden al reiniciar el servidor. Toda la lectura y escritura
// pasa por estas funciones, así que más adelante se puede cambiar por una
// base de datos sin tocar las rutas.

import { randomUUID } from 'node:crypto';
import type { DatosTrabajo, Trabajo } from '../tipos/trabajo.js';

const trabajos = new Map<string, Trabajo>();

export interface FiltrosTrabajo {
  tipo?: string;
  variedad?: string;
}

/** Devuelve los trabajos, del más reciente al más antiguo, con filtros opcionales. */
export function listarTrabajos(filtros: FiltrosTrabajo = {}): Trabajo[] {
  return [...trabajos.values()]
    .filter((t) => !filtros.tipo || t.tipo === filtros.tipo)
    .filter((t) => !filtros.variedad || t.variedad === filtros.variedad)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creadoEn.localeCompare(a.creadoEn));
}

export function obtenerTrabajo(id: string): Trabajo | undefined {
  return trabajos.get(id);
}

export function crearTrabajo(datos: DatosTrabajo): Trabajo {
  const ahora = new Date().toISOString();
  const trabajo: Trabajo = { id: randomUUID(), ...datos, creadoEn: ahora, actualizadoEn: ahora };
  trabajos.set(trabajo.id, trabajo);
  return trabajo;
}

/** Sustituye los datos de un trabajo existente. Devuelve undefined si no existe. */
export function actualizarTrabajo(id: string, datos: DatosTrabajo): Trabajo | undefined {
  const existente = trabajos.get(id);
  if (!existente) return undefined;
  const actualizado: Trabajo = { ...existente, ...datos, actualizadoEn: new Date().toISOString() };
  trabajos.set(id, actualizado);
  return actualizado;
}

/** Borra un trabajo. Devuelve true si existía. */
export function eliminarTrabajo(id: string): boolean {
  return trabajos.delete(id);
}

/** Carga unos trabajos de ejemplo para tener datos al arrancar. */
export function cargarDatosDeEjemplo(): void {
  const ejemplos: DatosTrabajo[] = [
    { tipo: 'riego', variedad: 'Hass', fecha: '2026-12-01', parcela: 'Bancal 1', descripcion: 'Riego por goteo, 2 horas' },
    { tipo: 'abonado', variedad: 'Bacon', fecha: '2026-12-03', parcela: 'Bancal 2', descripcion: 'Abono orgánico, 5 kg por árbol' },
    { tipo: 'poda', variedad: 'Hass', fecha: '2026-12-05', parcela: 'Bancal 1', descripcion: 'Poda de aclareo de ramas interiores' },
    { tipo: 'tratamiento', variedad: 'Bacon', fecha: '2026-12-08', parcela: 'Bancal 3', descripcion: 'Tratamiento con cobre contra hongos' },
  ];
  ejemplos.forEach(crearTrabajo);
}
