// Tipos que devuelve y espera la API /api/trabajos.
// Deben coincidir con server/src/tipos/trabajo.ts.

export const TIPOS_TRABAJO = ['riego', 'abonado', 'poda', 'tratamiento'] as const;
export type TipoTrabajo = (typeof TIPOS_TRABAJO)[number];

export const VARIEDADES = ['Hass', 'Bacon'] as const;
export type Variedad = (typeof VARIEDADES)[number];

export interface Trabajo {
  id: string;
  tipo: TipoTrabajo;
  variedad: Variedad;
  fecha: string; // AAAA-MM-DD
  parcela: string;
  descripcion: string;
  creadoEn: string;
  actualizadoEn: string;
}

export type DatosTrabajo = Pick<Trabajo, 'tipo' | 'variedad' | 'fecha' | 'parcela' | 'descripcion'>;
