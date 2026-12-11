// Rutas REST de /api/trabajos: listar, consultar, crear, modificar y borrar.

import { Router, type Request, type Response } from 'express';
import {
  actualizarTrabajo,
  contarTrabajos,
  crearTrabajo,
  eliminarTrabajo,
  listarTrabajos,
  obtenerParcela,
  obtenerTrabajo,
} from '../datos/almacen.js';
import { TIPOS_TRABAJO, VARIEDADES, type DatosTrabajo } from '../tipos/trabajo.js';
import { FORMATO_UUID } from './validacion.js';
import { requiereLogin } from '../seguridad/autenticacion.js';

export const rutasTrabajos = Router();

// Longitud máxima de la descripción (evita que llenen la base de datos con textos enormes).
const MAX_DESCRIPCION = 300;

// Número máximo de trabajos guardados (evita que llenen la memoria creando miles).
const MAX_TRABAJOS = 500;

type ResultadoValidacion = { ok: true; datos: DatosTrabajo } | { ok: false; errores: string[] };

/** Comprueba el cuerpo de la petición y devuelve los datos limpios o la lista de errores. */
function validarTrabajo(cuerpo: unknown): ResultadoValidacion {
  const errores: string[] = [];
  const c = (typeof cuerpo === 'object' && cuerpo !== null ? cuerpo : {}) as Record<string, unknown>;

  if (!TIPOS_TRABAJO.includes(c.tipo as never)) {
    errores.push(`"tipo" debe ser uno de: ${TIPOS_TRABAJO.join(', ')}`);
  }
  if (typeof c.fecha !== 'string' || !esFechaValida(c.fecha)) {
    errores.push('"fecha" debe tener el formato AAAA-MM-DD y ser una fecha real');
  }
  if (typeof c.parcelaId !== 'string' || !FORMATO_UUID.test(c.parcelaId)) {
    errores.push('"parcelaId" es obligatorio y debe ser el id de una parcela');
  }
  if (c.descripcion !== undefined && typeof c.descripcion !== 'string') {
    errores.push('"descripcion" debe ser texto');
  } else if (typeof c.descripcion === 'string' && c.descripcion.trim().length > MAX_DESCRIPCION) {
    errores.push(`"descripcion" no puede tener más de ${MAX_DESCRIPCION} caracteres`);
  }

  if (errores.length > 0) return { ok: false, errores };

  return {
    ok: true,
    datos: {
      tipo: c.tipo as DatosTrabajo['tipo'],
      fecha: c.fecha as string,
      parcelaId: c.parcelaId as string,
      descripcion: ((c.descripcion as string | undefined) ?? '').trim(),
    },
  };
}

function esFechaValida(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(texto);
}

/** Comprueba que la parcela del trabajo existe (integridad referencial). */
async function parcelaExiste(datos: DatosTrabajo): Promise<boolean> {
  return (await obtenerParcela(datos.parcelaId)) !== undefined;
}

// GET /api/trabajos?tipo=riego&variedad=Hass&parcelaId=...
rutasTrabajos.get('/', async (req: Request, res: Response) => {
  const tipo =
    typeof req.query.tipo === 'string' && TIPOS_TRABAJO.includes(req.query.tipo as never) ? req.query.tipo : undefined;
  const variedad =
    typeof req.query.variedad === 'string' && VARIEDADES.includes(req.query.variedad as never)
      ? req.query.variedad
      : undefined;
  const parcelaId =
    typeof req.query.parcelaId === 'string' && FORMATO_UUID.test(req.query.parcelaId) ? req.query.parcelaId : undefined;
  res.json(await listarTrabajos({ tipo, variedad, parcelaId }));
});

// GET /api/trabajos/:id
rutasTrabajos.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const trabajo = FORMATO_UUID.test(req.params.id) ? await obtenerTrabajo(req.params.id) : undefined;
  if (!trabajo) {
    res.status(404).json({ error: 'Trabajo no encontrado' });
    return;
  }
  res.json(trabajo);
});

// POST /api/trabajos  (solo con sesión iniciada)
rutasTrabajos.post('/', requiereLogin, async (req: Request, res: Response) => {
  const resultado = validarTrabajo(req.body);
  if (!resultado.ok) {
    res.status(400).json({ error: 'Datos no válidos', detalles: resultado.errores });
    return;
  }
  if (!(await parcelaExiste(resultado.datos))) {
    res.status(400).json({ error: 'Datos no válidos', detalles: ['La parcela no existe'] });
    return;
  }
  if ((await contarTrabajos()) >= MAX_TRABAJOS) {
    res.status(507).json({ error: `Se ha alcanzado el máximo de ${MAX_TRABAJOS} trabajos` });
    return;
  }
  res.status(201).json(await crearTrabajo(resultado.datos));
});

// PUT /api/trabajos/:id  (solo con sesión iniciada; sustituye todos los datos editables)
rutasTrabajos.put('/:id', requiereLogin, async (req: Request<{ id: string }>, res: Response) => {
  const resultado = validarTrabajo(req.body);
  if (!resultado.ok) {
    res.status(400).json({ error: 'Datos no válidos', detalles: resultado.errores });
    return;
  }
  if (!(await parcelaExiste(resultado.datos))) {
    res.status(400).json({ error: 'Datos no válidos', detalles: ['La parcela no existe'] });
    return;
  }
  const trabajo = FORMATO_UUID.test(req.params.id)
    ? await actualizarTrabajo(req.params.id, resultado.datos)
    : undefined;
  if (!trabajo) {
    res.status(404).json({ error: 'Trabajo no encontrado' });
    return;
  }
  res.json(trabajo);
});

// DELETE /api/trabajos/:id  (solo con sesión iniciada)
rutasTrabajos.delete('/:id', requiereLogin, async (req: Request<{ id: string }>, res: Response) => {
  if (!FORMATO_UUID.test(req.params.id) || !(await eliminarTrabajo(req.params.id))) {
    res.status(404).json({ error: 'Trabajo no encontrado' });
    return;
  }
  res.status(204).end();
});
