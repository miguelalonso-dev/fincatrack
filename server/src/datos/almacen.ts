// Almacén de datos: parcelas y trabajos.
//
// - Si existe la variable DATABASE_URL (o POSTGRES_URL), los datos se guardan en Postgres (Neon),
//   así no se pierden al reiniciar y todos los servidores de Vercel ven los mismos datos.
// - Si no existe, se usa un almacén en memoria (útil para probar en local y en los tests).
//
// Toda la lectura y escritura pasa por estas funciones: las rutas no saben qué almacén se usa.

import { randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { DatosParcela, DatosTrabajo, Parcela, Trabajo } from '../tipos/trabajo.js';
import { MIGRACIONES } from './migraciones.js';

export interface FiltrosTrabajo {
  tipo?: string;
  variedad?: string;
  parcelaId?: string;
}

/** Resultado de intentar borrar una parcela. */
export type ResultadoBorrarParcela = 'borrada' | 'no-existe' | 'tiene-trabajos';

const URL_BASE_DATOS = process.env.DATABASE_URL || process.env.POSTGRES_URL;

/** Indica qué almacén se está usando (se muestra en /api/salud). */
export const tipoAlmacen: 'postgres' | 'memoria' = URL_BASE_DATOS ? 'postgres' : 'memoria';

// ---------------------------------------------------------------------------
// Consultas SQL (se exportan para poder probarlas contra un Postgres de pruebas)
// ---------------------------------------------------------------------------
// Todas usan parámetros ($1, $2...): los valores viajan separados de la consulta,
// así que no es posible la inyección SQL.

const COLUMNAS_TRABAJO = `t.id, t.tipo, to_char(t.fecha, 'YYYY-MM-DD') AS fecha,
  t.parcela_id AS "parcelaId", p.nombre AS parcela, p.variedad, t.descripcion,
  to_char(t.creado_en AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "creadoEn",
  to_char(t.actualizado_en AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "actualizadoEn"`;

const COLUMNAS_PARCELA = `id, nombre, variedad, num_arboles AS "numArboles",
  to_char(creado_en AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "creadoEn"`;

export const CONSULTAS = {
  listarTrabajos: `SELECT ${COLUMNAS_TRABAJO}
    FROM trabajos t JOIN parcelas p ON p.id = t.parcela_id
    WHERE ($1::text IS NULL OR t.tipo = $1)
      AND ($2::text IS NULL OR p.variedad = $2)
      AND ($3::uuid IS NULL OR t.parcela_id = $3)
    ORDER BY t.fecha DESC, t.creado_en DESC
    LIMIT 1000`,
  obtenerTrabajo: `SELECT ${COLUMNAS_TRABAJO}
    FROM trabajos t JOIN parcelas p ON p.id = t.parcela_id
    WHERE t.id = $1`,
  contarTrabajos: `SELECT count(*)::int AS total FROM trabajos`,
  crearTrabajo: `INSERT INTO trabajos (id, tipo, fecha, parcela_id, descripcion)
    VALUES ($1, $2, $3, $4, $5)`,
  actualizarTrabajo: `UPDATE trabajos SET tipo = $2, fecha = $3, parcela_id = $4, descripcion = $5,
      actualizado_en = now()
    WHERE id = $1`,
  eliminarTrabajo: `DELETE FROM trabajos WHERE id = $1`,
  listarParcelas: `SELECT ${COLUMNAS_PARCELA} FROM parcelas ORDER BY nombre`,
  obtenerParcela: `SELECT ${COLUMNAS_PARCELA} FROM parcelas WHERE id = $1`,
  contarParcelas: `SELECT count(*)::int AS total FROM parcelas`,
  crearParcela: `INSERT INTO parcelas (nombre, variedad, num_arboles) VALUES ($1, $2, $3)
    ON CONFLICT (nombre) DO NOTHING
    RETURNING ${COLUMNAS_PARCELA}`,
  trabajosDeParcela: `SELECT count(*)::int AS total FROM trabajos WHERE parcela_id = $1`,
  eliminarParcela: `DELETE FROM parcelas WHERE id = $1`,
};

// ---------------------------------------------------------------------------
// Almacén en memoria
// ---------------------------------------------------------------------------

/** En memoria el trabajo se guarda igual que en la tabla: solo con el id de la parcela. */
type TrabajoGuardado = Omit<Trabajo, 'parcela' | 'variedad'>;

const parcelasEnMemoria = new Map<string, Parcela>();
const trabajosEnMemoria = new Map<string, TrabajoGuardado>();

function crearParcelaEnMemoria(datos: DatosParcela): Parcela | null {
  const repetida = [...parcelasEnMemoria.values()].some((p) => p.nombre === datos.nombre);
  if (repetida) return null;
  const parcela: Parcela = { id: randomUUID(), ...datos, creadoEn: new Date().toISOString() };
  parcelasEnMemoria.set(parcela.id, parcela);
  return parcela;
}

function crearTrabajoEnMemoria(datos: DatosTrabajo): TrabajoGuardado {
  const ahora = new Date().toISOString();
  const trabajo: TrabajoGuardado = { id: randomUUID(), ...datos, creadoEn: ahora, actualizadoEn: ahora };
  trabajosEnMemoria.set(trabajo.id, trabajo);
  return trabajo;
}

/** Hace en memoria lo mismo que el JOIN: añade el nombre y la variedad de la parcela. */
function unirConParcela(trabajo: TrabajoGuardado): Trabajo {
  const parcela = parcelasEnMemoria.get(trabajo.parcelaId);
  return { ...trabajo, parcela: parcela?.nombre ?? '', variedad: parcela?.variedad ?? 'Hass' };
}

if (tipoAlmacen === 'memoria') {
  // Mismos datos de ejemplo que la migración 4.
  const ids = new Map<string, string>();
  for (const [nombre, variedad] of [
    ['Bancal 1', 'Hass'],
    ['Bancal 2', 'Bacon'],
    ['Bancal 3', 'Bacon'],
    ['Bancal 4', 'Hass'],
  ] as const) {
    ids.set(nombre, crearParcelaEnMemoria({ nombre, variedad, numArboles: 25 })!.id);
  }
  const ejemplos: [DatosTrabajo['tipo'], string, string, string][] = [
    ['riego', '2026-12-01', 'Bancal 1', 'Riego por goteo, 2 horas'],
    ['abonado', '2026-12-03', 'Bancal 2', 'Abono orgánico, 5 kg por árbol'],
    ['poda', '2026-12-05', 'Bancal 1', 'Poda de aclareo de ramas interiores'],
    ['tratamiento', '2026-12-08', 'Bancal 3', 'Tratamiento con cobre contra hongos'],
  ];
  for (const [tipo, fecha, parcela, descripcion] of ejemplos) {
    crearTrabajoEnMemoria({ tipo, fecha, parcelaId: ids.get(parcela)!, descripcion });
  }
}

// ---------------------------------------------------------------------------
// Conexión con Postgres y migraciones
// ---------------------------------------------------------------------------

const sql = URL_BASE_DATOS ? neon(URL_BASE_DATOS) : null;

// Número cualquiera para el bloqueo: si dos servidores arrancan a la vez, solo uno migra.
const CLAVE_BLOQUEO_MIGRACIONES = 20261211;

let migracionesListas: Promise<void> | null = null;

/**
 * Aplica las migraciones pendientes, en orden y una sola vez.
 * Cada migración va en una transacción: o se aplica entera o no se aplica nada.
 */
export async function migrar(): Promise<number[]> {
  if (!sql) return [];

  await sql`CREATE TABLE IF NOT EXISTS migraciones (
    version     integer PRIMARY KEY,
    nombre      text NOT NULL,
    aplicada_en timestamptz NOT NULL DEFAULT now()
  )`;

  const filas = (await sql`SELECT version FROM migraciones`) as { version: number }[];
  const aplicadas = new Set(filas.map((f) => f.version));
  const nuevas: number[] = [];

  for (const migracion of [...MIGRACIONES].sort((a, b) => a.version - b.version)) {
    if (aplicadas.has(migracion.version)) continue;
    try {
      await sql.transaction([
        sql`SELECT pg_advisory_xact_lock(${CLAVE_BLOQUEO_MIGRACIONES})`,
        ...migracion.sentencias.map((sentencia) => sql.query(sentencia)),
        sql`INSERT INTO migraciones (version, nombre) VALUES (${migracion.version}, ${migracion.nombre})
            ON CONFLICT (version) DO NOTHING`,
      ]);
      nuevas.push(migracion.version);
    } catch (error) {
      // Si otro servidor la aplicó a la vez, no es un error.
      const yaAplicada = (await sql`SELECT 1 FROM migraciones WHERE version = ${migracion.version}`) as unknown[];
      if (yaAplicada.length === 0) throw error;
    }
  }
  return nuevas;
}

/** Se asegura de que la base de datos está al día antes de la primera consulta. */
function prepararBaseDeDatos(): Promise<void> {
  migracionesListas ??= migrar()
    .then(() => undefined)
    .catch((error: unknown) => {
      migracionesListas = null; // permite reintentar en la siguiente petición
      throw error;
    });
  return migracionesListas;
}

async function consultar<T>(consulta: string, parametros: unknown[] = []): Promise<T[]> {
  await prepararBaseDeDatos();
  return (await sql!.query(consulta, parametros)) as T[];
}

// ---------------------------------------------------------------------------
// Funciones públicas: parcelas
// ---------------------------------------------------------------------------

export async function listarParcelas(): Promise<Parcela[]> {
  if (!sql) return [...parcelasEnMemoria.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
  return consultar<Parcela>(CONSULTAS.listarParcelas);
}

export async function obtenerParcela(id: string): Promise<Parcela | undefined> {
  if (!sql) return parcelasEnMemoria.get(id);
  const [fila] = await consultar<Parcela>(CONSULTAS.obtenerParcela, [id]);
  return fila;
}

export async function contarParcelas(): Promise<number> {
  if (!sql) return parcelasEnMemoria.size;
  const [{ total }] = await consultar<{ total: number }>(CONSULTAS.contarParcelas);
  return total;
}

/** Crea una parcela. Devuelve null si ya existe otra con el mismo nombre. */
export async function crearParcela(datos: DatosParcela): Promise<Parcela | null> {
  if (!sql) return crearParcelaEnMemoria(datos);
  const [fila] = await consultar<Parcela>(CONSULTAS.crearParcela, [datos.nombre, datos.variedad, datos.numArboles]);
  return fila ?? null;
}

/** Borra una parcela, salvo que tenga trabajos (la clave foránea no lo permitiría). */
export async function eliminarParcela(id: string): Promise<ResultadoBorrarParcela> {
  if (!sql) {
    if (!parcelasEnMemoria.has(id)) return 'no-existe';
    if ([...trabajosEnMemoria.values()].some((t) => t.parcelaId === id)) return 'tiene-trabajos';
    parcelasEnMemoria.delete(id);
    return 'borrada';
  }
  if (!(await obtenerParcela(id))) return 'no-existe';
  const [{ total }] = await consultar<{ total: number }>(CONSULTAS.trabajosDeParcela, [id]);
  if (total > 0) return 'tiene-trabajos';
  await consultar(CONSULTAS.eliminarParcela, [id]);
  return 'borrada';
}

// ---------------------------------------------------------------------------
// Funciones públicas: trabajos
// ---------------------------------------------------------------------------

/** Devuelve los trabajos, del más reciente al más antiguo, con filtros opcionales. */
export async function listarTrabajos(filtros: FiltrosTrabajo = {}): Promise<Trabajo[]> {
  if (!sql) {
    return [...trabajosEnMemoria.values()]
      .map(unirConParcela)
      .filter((t) => !filtros.tipo || t.tipo === filtros.tipo)
      .filter((t) => !filtros.variedad || t.variedad === filtros.variedad)
      .filter((t) => !filtros.parcelaId || t.parcelaId === filtros.parcelaId)
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creadoEn.localeCompare(a.creadoEn));
  }
  return consultar<Trabajo>(CONSULTAS.listarTrabajos, [
    filtros.tipo ?? null,
    filtros.variedad ?? null,
    filtros.parcelaId ?? null,
  ]);
}

export async function contarTrabajos(): Promise<number> {
  if (!sql) return trabajosEnMemoria.size;
  const [{ total }] = await consultar<{ total: number }>(CONSULTAS.contarTrabajos);
  return total;
}

export async function obtenerTrabajo(id: string): Promise<Trabajo | undefined> {
  if (!sql) {
    const trabajo = trabajosEnMemoria.get(id);
    return trabajo ? unirConParcela(trabajo) : undefined;
  }
  const [fila] = await consultar<Trabajo>(CONSULTAS.obtenerTrabajo, [id]);
  return fila;
}

export async function crearTrabajo(datos: DatosTrabajo): Promise<Trabajo> {
  if (!sql) return unirConParcela(crearTrabajoEnMemoria(datos));
  const id = randomUUID();
  await consultar(CONSULTAS.crearTrabajo, [id, datos.tipo, datos.fecha, datos.parcelaId, datos.descripcion]);
  return (await obtenerTrabajo(id))!;
}

/** Sustituye los datos de un trabajo existente. Devuelve undefined si no existe. */
export async function actualizarTrabajo(id: string, datos: DatosTrabajo): Promise<Trabajo | undefined> {
  if (!sql) {
    const existente = trabajosEnMemoria.get(id);
    if (!existente) return undefined;
    const actualizado: TrabajoGuardado = { ...existente, ...datos, actualizadoEn: new Date().toISOString() };
    trabajosEnMemoria.set(id, actualizado);
    return unirConParcela(actualizado);
  }
  if (!(await obtenerTrabajo(id))) return undefined;
  await consultar(CONSULTAS.actualizarTrabajo, [id, datos.tipo, datos.fecha, datos.parcelaId, datos.descripcion]);
  return obtenerTrabajo(id);
}

/** Borra un trabajo. Devuelve true si existía. */
export async function eliminarTrabajo(id: string): Promise<boolean> {
  if (!sql) return trabajosEnMemoria.delete(id);
  if (!(await obtenerTrabajo(id))) return false;
  await consultar(CONSULTAS.eliminarTrabajo, [id]);
  return true;
}
