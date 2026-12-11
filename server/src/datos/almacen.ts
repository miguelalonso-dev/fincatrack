// Almacén de los trabajos.
//
// - Si existe la variable DATABASE_URL (o POSTGRES_URL), los datos se guardan en Postgres (Neon),
//   así no se pierden al reiniciar y todos los servidores de Vercel ven los mismos datos.
// - Si no existe, se usa un almacén en memoria (útil para probar en local sin base de datos).
//
// Toda la lectura y escritura pasa por estas funciones: las rutas no saben qué almacén se usa.

import { randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { DatosTrabajo, Trabajo } from '../tipos/trabajo.js';

export interface FiltrosTrabajo {
  tipo?: string;
  variedad?: string;
}

const EJEMPLOS: DatosTrabajo[] = [
  { tipo: 'riego', variedad: 'Hass', fecha: '2026-12-01', parcela: 'Bancal 1', descripcion: 'Riego por goteo, 2 horas' },
  { tipo: 'abonado', variedad: 'Bacon', fecha: '2026-12-03', parcela: 'Bancal 2', descripcion: 'Abono orgánico, 5 kg por árbol' },
  { tipo: 'poda', variedad: 'Hass', fecha: '2026-12-05', parcela: 'Bancal 1', descripcion: 'Poda de aclareo de ramas interiores' },
  { tipo: 'tratamiento', variedad: 'Bacon', fecha: '2026-12-08', parcela: 'Bancal 3', descripcion: 'Tratamiento con cobre contra hongos' },
];

const URL_BASE_DATOS = process.env.DATABASE_URL || process.env.POSTGRES_URL;

/** Indica qué almacén se está usando (se muestra en /api/salud). */
export const tipoAlmacen: 'postgres' | 'memoria' = URL_BASE_DATOS ? 'postgres' : 'memoria';

// ---------------------------------------------------------------------------
// Almacén en memoria
// ---------------------------------------------------------------------------

const memoria = new Map<string, Trabajo>();

function crearEnMemoria(datos: DatosTrabajo): Trabajo {
  const ahora = new Date().toISOString();
  const trabajo: Trabajo = { id: randomUUID(), ...datos, creadoEn: ahora, actualizadoEn: ahora };
  memoria.set(trabajo.id, trabajo);
  return trabajo;
}

if (tipoAlmacen === 'memoria') {
  EJEMPLOS.forEach(crearEnMemoria);
}

// ---------------------------------------------------------------------------
// Almacén en Postgres
// ---------------------------------------------------------------------------

// Las consultas usan plantillas sql`...`: los valores se envían aparte de la consulta,
// así que no es posible la inyección SQL.
const sql = URL_BASE_DATOS ? neon(URL_BASE_DATOS) : null;

// Fila tal y como la devuelve la consulta.
type FilaTrabajo = Trabajo;

const COLUMNAS = `id, tipo, variedad, to_char(fecha, 'YYYY-MM-DD') AS fecha, parcela, descripcion,
  to_char(creado_en AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "creadoEn",
  to_char(actualizado_en AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "actualizadoEn"`;

let tablaLista: Promise<void> | null = null;

/** Crea la tabla (si no existe) y mete los ejemplos si está vacía. Se hace una sola vez por servidor. */
function prepararTabla(): Promise<void> {
  if (!sql) return Promise.resolve();
  tablaLista ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS trabajos (
        id             uuid PRIMARY KEY,
        tipo           text NOT NULL CHECK (tipo IN ('riego', 'abonado', 'poda', 'tratamiento')),
        variedad       text NOT NULL CHECK (variedad IN ('Hass', 'Bacon')),
        fecha          date NOT NULL,
        parcela        varchar(50) NOT NULL,
        descripcion    varchar(300) NOT NULL DEFAULT '',
        creado_en      timestamptz NOT NULL DEFAULT now(),
        actualizado_en timestamptz NOT NULL DEFAULT now()
      )`;
    const [{ total }] = (await sql`SELECT count(*)::int AS total FROM trabajos`) as { total: number }[];
    if (total === 0) {
      for (const datos of EJEMPLOS) {
        await sql`INSERT INTO trabajos (id, tipo, variedad, fecha, parcela, descripcion)
          VALUES (${randomUUID()}, ${datos.tipo}, ${datos.variedad}, ${datos.fecha}, ${datos.parcela}, ${datos.descripcion})`;
      }
    }
  })().catch((error: unknown) => {
    // Si falla, permitimos reintentar en la siguiente petición.
    tablaLista = null;
    throw error;
  });
  return tablaLista;
}

/** Ejecuta una consulta con las columnas estándar y devuelve las filas. */
async function consultar(consulta: string, parametros: unknown[]): Promise<FilaTrabajo[]> {
  await prepararTabla();
  return (await sql!.query(consulta.replace('{COLUMNAS}', COLUMNAS), parametros)) as FilaTrabajo[];
}

// ---------------------------------------------------------------------------
// Funciones públicas (las usan las rutas)
// ---------------------------------------------------------------------------

/** Devuelve los trabajos, del más reciente al más antiguo, con filtros opcionales. */
export async function listarTrabajos(filtros: FiltrosTrabajo = {}): Promise<Trabajo[]> {
  if (!sql) {
    return [...memoria.values()]
      .filter((t) => !filtros.tipo || t.tipo === filtros.tipo)
      .filter((t) => !filtros.variedad || t.variedad === filtros.variedad)
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creadoEn.localeCompare(a.creadoEn));
  }
  return consultar(
    `SELECT {COLUMNAS} FROM trabajos
     WHERE ($1::text IS NULL OR tipo = $1) AND ($2::text IS NULL OR variedad = $2)
     ORDER BY fecha DESC, creado_en DESC
     LIMIT 1000`,
    [filtros.tipo ?? null, filtros.variedad ?? null],
  );
}

export async function contarTrabajos(): Promise<number> {
  if (!sql) return memoria.size;
  await prepararTabla();
  const [{ total }] = (await sql`SELECT count(*)::int AS total FROM trabajos`) as { total: number }[];
  return total;
}

export async function obtenerTrabajo(id: string): Promise<Trabajo | undefined> {
  if (!sql) return memoria.get(id);
  const [fila] = await consultar(`SELECT {COLUMNAS} FROM trabajos WHERE id = $1`, [id]);
  return fila;
}

export async function crearTrabajo(datos: DatosTrabajo): Promise<Trabajo> {
  if (!sql) return crearEnMemoria(datos);
  const [fila] = await consultar(
    `INSERT INTO trabajos (id, tipo, variedad, fecha, parcela, descripcion)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING {COLUMNAS}`,
    [randomUUID(), datos.tipo, datos.variedad, datos.fecha, datos.parcela, datos.descripcion],
  );
  return fila;
}

/** Sustituye los datos de un trabajo existente. Devuelve undefined si no existe. */
export async function actualizarTrabajo(id: string, datos: DatosTrabajo): Promise<Trabajo | undefined> {
  if (!sql) {
    const existente = memoria.get(id);
    if (!existente) return undefined;
    const actualizado: Trabajo = { ...existente, ...datos, actualizadoEn: new Date().toISOString() };
    memoria.set(id, actualizado);
    return actualizado;
  }
  const [fila] = await consultar(
    `UPDATE trabajos SET tipo = $2, variedad = $3, fecha = $4, parcela = $5, descripcion = $6,
       actualizado_en = now()
     WHERE id = $1 RETURNING {COLUMNAS}`,
    [id, datos.tipo, datos.variedad, datos.fecha, datos.parcela, datos.descripcion],
  );
  return fila;
}

/** Borra un trabajo. Devuelve true si existía. */
export async function eliminarTrabajo(id: string): Promise<boolean> {
  if (!sql) return memoria.delete(id);
  await prepararTabla();
  const filas = (await sql`DELETE FROM trabajos WHERE id = ${id} RETURNING id`) as unknown[];
  return filas.length > 0;
}
