// Tipos de datos del dominio: las parcelas de la finca y los trabajos que se hacen en ellas.

/** Tipos de trabajo que se pueden registrar. */
export const TIPOS_TRABAJO = ['riego', 'abonado', 'poda', 'tratamiento'] as const;
export type TipoTrabajo = (typeof TIPOS_TRABAJO)[number];

/** Variedades de aguacate que hay en la finca. */
export const VARIEDADES = ['Hass', 'Bacon'] as const;
export type Variedad = (typeof VARIEDADES)[number];

/** Una parcela (bancal) de la finca. Cada parcela tiene una sola variedad. */
export interface Parcela {
  id: string;
  /** Nombre único, por ejemplo "Bancal 3". */
  nombre: string;
  variedad: Variedad;
  numArboles: number;
  creadoEn: string;
}

/** Datos que envía el cliente para crear una parcela. */
export type DatosParcela = Pick<Parcela, 'nombre' | 'variedad' | 'numArboles'>;

/**
 * Un trabajo tal y como lo devuelve la API.
 * En la base de datos el trabajo solo guarda parcela_id (clave foránea);
 * `parcela` y `variedad` se obtienen con un JOIN a la tabla parcelas.
 */
export interface Trabajo {
  id: string;
  tipo: TipoTrabajo;
  /** Fecha en la que se hizo el trabajo, formato AAAA-MM-DD. */
  fecha: string;
  /** Id de la parcela donde se hizo (relación con la tabla parcelas). */
  parcelaId: string;
  /** Nombre de la parcela (viene del JOIN). */
  parcela: string;
  /** Variedad de la parcela (viene del JOIN). */
  variedad: Variedad;
  /** Notas libres: producto usado, litros, observaciones... */
  descripcion: string;
  /** Marcas de tiempo ISO generadas por el servidor. */
  creadoEn: string;
  actualizadoEn: string;
}

/** Datos que envía el cliente para crear o modificar un trabajo. */
export type DatosTrabajo = Pick<Trabajo, 'tipo' | 'fecha' | 'parcelaId' | 'descripcion'>;
