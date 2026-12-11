// Punto de entrada del servidor: configura Express y arranca la API.

import './cargarEntorno.js';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { rutasTrabajos } from './rutas/trabajos.js';
import { rutasLogin } from './rutas/login.js';
import { rutasParcelas } from './rutas/parcelas.js';
import { tipoAlmacen } from './datos/almacen.js';

const PUERTO = Number(process.env.PORT) || 3001;

const app = express();

// No revelamos que el servidor usa Express (cabecera X-Powered-By).
app.disable('x-powered-by');

// Vercel pone un proxy delante: así el límite de peticiones ve la IP real del visitante.
app.set('trust proxy', 1);

// Cabeceras de seguridad HTTP (evitan clickjacking, sniffing de tipos, etc.).
app.use(helmet());

// CORS: solo nuestra web (en Vercel y en local) puede llamar a esta API desde el navegador.
const ORIGENES_PERMITIDOS = ['https://fincatrack-cyan.vercel.app', 'http://localhost:5173'];
app.use(cors({ origin: ORIGENES_PERMITIDOS }));

// Límite de peticiones: como máximo 100 cada 15 minutos por IP (frena spam y ataques de fuerza bruta).
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Demasiadas peticiones, espera unos minutos' },
  }),
);

// Interpreta los cuerpos JSON de las peticiones, como máximo 10 KB (evita cuerpos gigantes).
app.use(express.json({ limit: '10kb' }));

// Comprobación rápida de que el servidor está vivo.
app.get('/api/salud', (_req, res) => {
  res.json({ estado: 'ok', almacen: tipoAlmacen });
});

app.use('/api/login', rutasLogin);
app.use('/api/parcelas', rutasParcelas);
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
  if (err.type === 'entity.too.large') {
    res.status(413).json({ error: 'El cuerpo de la petición es demasiado grande' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// En las pruebas automáticas no arrancamos el servidor: los tests usan la app directamente.
if (process.env.NODE_ENV !== 'test') {
  app.listen(PUERTO, () => {
    console.log(`FincaTrack API escuchando en http://localhost:${PUERTO}`);
  });
}

export default app;
