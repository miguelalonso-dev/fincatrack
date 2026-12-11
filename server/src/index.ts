// Punto de entrada del servidor: configura Express y arranca la API.

import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { cargarDatosDeEjemplo } from './datos/almacen.js';
import { rutasTrabajos } from './rutas/trabajos.js';

const PUERTO = Number(process.env.PORT) || 3001;

const app = express();

// Permite que la web (en otro dominio, como Vercel) pueda llamar a esta API.
app.use(cors());

// Interpreta los cuerpos JSON de las peticiones.
app.use(express.json());

// Comprobación rápida de que el servidor está vivo.
app.get('/api/salud', (_req, res) => {
  res.json({ estado: 'ok' });
});

app.use('/api/trabajos', rutasTrabajos);

// Cualquier otra ruta de la API no existe.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejo de errores: JSON mal formado y errores inesperados.
app.use((err: Error & { type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

cargarDatosDeEjemplo();

app.listen(PUERTO, () => {
  console.log(`FincaTrack API escuchando en http://localhost:${PUERTO}`);
});
