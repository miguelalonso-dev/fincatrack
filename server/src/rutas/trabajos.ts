// Rutas REST de /api/trabajos: listar, consultar, crear, modificar y borrar.

import { Router, type Request, type Response } from 'express';
import {
  actualizarTrabajo,
  crearTrabajo,
  eliminarTrabajo,
  listarTrabajos,
  obtenerTrabajo,
} from '../datos/almacen.js';
import { TIPOS_TRABAJO, VARIEDADES, type DatosTrabajo } from '../tipos/trabajo.js';

export const rutasTrabajos = Router();

type ResultadoValidacion = { ok: true; datos: DatosTrabajo } | { ok: false; errores: string[] };

/** Comprueba el cuerpo de la petición y devuelve los datos limpios o la lista de errores. */
function validarTrabajo(cuerpo: unknown): ResultadoValidacion {
  const errores: string[] = [];
  const c = (typeof cuerpo === 'object' && cuerpo !== null ? cuerpo : {}) as Record<string, unknown>;

  if (!TIPOS_TRABAJO.includes(c.tipo as never)) {
    errores.push(`"tipo" debe ser uno de: ${TIPOS_TRABAJO.join(', ')}`);
  }
  if (!VARIEDADES.includes(c.variedad as never)) {
    errores.push(`"variedad" debe ser una de: ${VARIEDADES.join(', ')}`);
  }
  if (typeof c.fecha !== 'string' || !esFechaValida(c.fecha)) {
    errores.push('"fecha" debe tener el formato AAAA-MM-DD y ser una fecha real');
  }
  if (typeof c.parcela !== 'string' || c.parcela.trim() === '') {
    errores.push('"parcela" es obligatoria');
  }
  if (c.descripcion !== undefined && typeof c.descripcion !== 'string') {
    errores.push('"descripcion" debe ser texto');
  }

  if (errores.length > 0) return { ok: false, errores };

  return {
    ok: true,
    datos: {
      tipo: c.tipo as DatosTrabajo['tipo'],
      variedad: c.variedad as DatosTrabajo['variedad'],
      fecha: c.fecha as string,
      parcela: (c.parcela as string).trim(),
      descripcion: ((c.descripcion as string | undefined) ?? '').trim(),
    },
  };
}

function esFechaValida(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(texto);
}

// GET /api/trabajos?tipo=riego&variedad=Hass
rutasTrabajos.get('/', (req: Request, res: Response) => {
  const tipo = typeof req.query.tipo === 'string' ? req.query.tipo : undefined;
  const variedad = typeof req.query.variedad === 'string' ? req.query.variedad : undefined;
  res.json(listarTrabajos({ tipo, variedad }));
});

// GET /api/trabajos/:id
rutasTrabajos.get('/:id', (req: Request<{ id: string }>, res: Response) => {
  const trabajo = obtenerTrabajo(req.params.id);
  if (!trabajo) {
    res.status(404).json({ error: 'Trabajo no encontrado' });
    return;
  }
  res.json(trabajo);
});

// POST /api/trabajos
rutasTrabajos.post('/', (req: Request, res: Response) => {
  const resultado = validarTrabajo(req.body);
  if (!resultado.ok) {
    res.status(400).json({ error: 'Datos no válidos', detalles: resultado.errores });
    return;
  }
  res.status(201).json(crearTrabajo(resultado.datos));
});

// PUT /api/trabajos/:id  (sustituye todos los datos editables del trabajo)
rutasTrabajos.put('/:id', (req: Request<{ id: string }>, res: Response) => {
  const resultado = validarTrabajo(req.body);
  if (!resultado.ok) {
    res.status(400).json({ error: 'Datos no válidos', detalles: resultado.errores });
    return;
  }
  const trabajo = actualizarTrabajo(req.params.id, resultado.datos);
  if (!trabajo) {
    res.status(404).json({ error: 'Trabajo no encontrado' });
    return;
  }
  res.json(trabajo);
});

// DELETE /api/trabajos/:id
rutasTrabajos.delete('/:id', (req: Request<{ id: string }>, res: Response) => {
  if (!eliminarTrabajo(req.params.id)) {
    res.status(404).json({ error: 'Trabajo no encontrado' });
    return;
  }
  res.status(204).end();
});
