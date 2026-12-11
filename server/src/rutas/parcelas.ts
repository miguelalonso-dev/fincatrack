// Rutas REST de /api/parcelas: listar (público), crear y borrar (solo con sesión iniciada).

import { Router, type Request, type Response } from 'express';
import { contarParcelas, crearParcela, eliminarParcela, listarParcelas } from '../datos/almacen.js';
import { VARIEDADES, type DatosParcela } from '../tipos/trabajo.js';
import { requiereLogin } from '../seguridad/autenticacion.js';
import { FORMATO_UUID } from './validacion.js';

export const rutasParcelas = Router();

const MAX_NOMBRE = 50;
const MAX_ARBOLES = 10000;
// Número máximo de parcelas (evita que llenen la base de datos).
const MAX_PARCELAS = 100;

type ResultadoValidacion = { ok: true; datos: DatosParcela } | { ok: false; errores: string[] };

function validarParcela(cuerpo: unknown): ResultadoValidacion {
  const errores: string[] = [];
  const c = (typeof cuerpo === 'object' && cuerpo !== null ? cuerpo : {}) as Record<string, unknown>;

  if (typeof c.nombre !== 'string' || c.nombre.trim() === '') {
    errores.push('"nombre" es obligatorio');
  } else if (c.nombre.trim().length > MAX_NOMBRE) {
    errores.push(`"nombre" no puede tener más de ${MAX_NOMBRE} caracteres`);
  }
  if (!VARIEDADES.includes(c.variedad as never)) {
    errores.push(`"variedad" debe ser una de: ${VARIEDADES.join(', ')}`);
  }
  if (typeof c.numArboles !== 'number' || !Number.isInteger(c.numArboles) || c.numArboles < 0 || c.numArboles > MAX_ARBOLES) {
    errores.push(`"numArboles" debe ser un número entero entre 0 y ${MAX_ARBOLES}`);
  }

  if (errores.length > 0) return { ok: false, errores };
  return {
    ok: true,
    datos: {
      nombre: (c.nombre as string).trim(),
      variedad: c.variedad as DatosParcela['variedad'],
      numArboles: c.numArboles as number,
    },
  };
}

// GET /api/parcelas
rutasParcelas.get('/', async (_req: Request, res: Response) => {
  res.json(await listarParcelas());
});

// POST /api/parcelas  (solo con sesión iniciada)
rutasParcelas.post('/', requiereLogin, async (req: Request, res: Response) => {
  const resultado = validarParcela(req.body);
  if (!resultado.ok) {
    res.status(400).json({ error: 'Datos no válidos', detalles: resultado.errores });
    return;
  }
  if ((await contarParcelas()) >= MAX_PARCELAS) {
    res.status(507).json({ error: `Se ha alcanzado el máximo de ${MAX_PARCELAS} parcelas` });
    return;
  }
  const parcela = await crearParcela(resultado.datos);
  if (!parcela) {
    res.status(409).json({ error: 'Ya existe una parcela con ese nombre' });
    return;
  }
  res.status(201).json(parcela);
});

// DELETE /api/parcelas/:id  (solo con sesión iniciada; no se puede si tiene trabajos)
rutasParcelas.delete('/:id', requiereLogin, async (req: Request<{ id: string }>, res: Response) => {
  if (!FORMATO_UUID.test(req.params.id)) {
    res.status(404).json({ error: 'Parcela no encontrada' });
    return;
  }
  const resultado = await eliminarParcela(req.params.id);
  if (resultado === 'no-existe') {
    res.status(404).json({ error: 'Parcela no encontrada' });
    return;
  }
  if (resultado === 'tiene-trabajos') {
    res.status(409).json({ error: 'No se puede borrar: la parcela tiene trabajos registrados' });
    return;
  }
  res.status(204).end();
});
