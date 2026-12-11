// Tipos de datos del dominio: los trabajos que se hacen en la finca.

/** Tipos de trabajo que se pueden registrar. */
export const TIPOS_TRABAJO = ['riego', 'abonado', 'poda', 'tratamiento'] as const;
export type TipoTrabajo = (typeof TIPOS_TRABAJO)[number];

/** Variedades de aguacate que hay en la finca. */
export const VARIEDADES = ['Hass', 'Bacon'] as const;
export type Variedad = (typeof VARIEDADES)[number];

/** Un trabajo tal y como se guarda y se devuelve por la API. */
export interface Trabajo {
  id: string;
  tipo: TipoTrabajo;
  variedad: Variedad;
  /** Fecha en la que se hizo el trabajo, formato AAAA-MM-DD. */
  fecha: string;
  /** Parcela o sector de la finca (por ejemplo "Bancal 3"). */
  parcela: string;
  /** Notas libres: producto usado, litros, observaciones... */
  descripcion: string;
  /** Marcas de tiempo ISO generadas por el servidor. */
  creadoEn: string;
  actualizadoEn: string;
}

/** Datos que envía el cliente para crear o modificar un trabajo. */
export type DatosTrabajo = Pick<Trabajo, 'tipo' | 'variedad' | 'fecha' | 'parcela' | 'descripcion'>;
