// Ruta de login: POST /api/login con { usuario, password } devuelve { token }.

import { Router, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { iniciarSesion, loginConfigurado } from '../seguridad/autenticacion.js';

export const rutasLogin = Router();

// Límite muy estricto: 5 intentos cada 15 minutos por IP (frena la fuerza bruta de contraseñas).
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { error: 'Demasiados intentos de inicio de sesión, espera 15 minutos' },
});

rutasLogin.post('/', limiteLogin, async (req: Request, res: Response) => {
  if (!loginConfigurado()) {
    res.status(503).json({ error: 'El inicio de sesión no está configurado en el servidor' });
    return;
  }

  const { usuario, password } = (req.body ?? {}) as Record<string, unknown>;
  if (
    typeof usuario !== 'string' ||
    typeof password !== 'string' ||
    usuario.length === 0 ||
    password.length === 0 ||
    usuario.length > 100 ||
    password.length > 200
  ) {
    res.status(400).json({ error: 'Usuario y contraseña obligatorios' });
    return;
  }

  const token = await iniciarSesion(usuario, password);
  if (!token) {
    // Mismo mensaje para usuario o contraseña incorrectos: no damos pistas.
    res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    return;
  }
  res.json({ token });
});
