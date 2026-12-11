// Autenticación de FincaTrack: login con usuario y contraseña, y tokens JWT.
//
// Los datos secretos NO están en el código: se leen de variables de entorno.
//   ADMIN_USUARIO        -> nombre de usuario del administrador
//   ADMIN_PASSWORD_HASH  -> hash de la contraseña (se genera con: npm run generar-hash)
//   JWT_SECRET           -> clave larga y aleatoria para firmar los tokens

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { SignJWT, jwtVerify } from 'jose';

const DURACION_TOKEN = '8h';
const EMISOR = 'fincatrack';

/** Lee la configuración de seguridad. Devuelve null si falta algo. */
function configuracion() {
  const usuario = process.env.ADMIN_USUARIO;
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const secreto = process.env.JWT_SECRET;
  if (!usuario || !hash || !secreto || secreto.length < 32) return null;
  return { usuario, hash, clave: new TextEncoder().encode(secreto) };
}

/** Crea el hash de una contraseña con scrypt y una sal aleatoria. Formato: scrypt$sal$hash */
export function crearHashPassword(password: string): string {
  const sal = randomBytes(16).toString('hex');
  const hash = scryptSync(password, sal, 64).toString('hex');
  return `scrypt$${sal}$${hash}`;
}

/** Compara la contraseña con el hash guardado en tiempo constante (evita ataques de tiempo). */
function passwordCorrecta(password: string, guardado: string): boolean {
  const [algoritmo, sal, hashGuardado] = guardado.split('$');
  if (algoritmo !== 'scrypt' || !sal || !hashGuardado) return false;
  const esperado = Buffer.from(hashGuardado, 'hex');
  const calculado = scryptSync(password, sal, esperado.length);
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}

/** Compara dos textos en tiempo constante. */
function textosIguales(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

/** Comprueba usuario y contraseña. Si son correctos devuelve un token JWT; si no, null. */
export async function iniciarSesion(usuario: string, password: string): Promise<string | null> {
  const config = configuracion();
  if (!config) return null;

  // Calculamos siempre la contraseña (aunque el usuario esté mal) para no dar pistas por el tiempo de respuesta.
  const passwordOk = passwordCorrecta(password, config.hash);
  const usuarioOk = textosIguales(usuario, config.usuario);
  if (!usuarioOk || !passwordOk) return null;

  return new SignJWT({ rol: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(config.usuario)
    .setIssuer(EMISOR)
    .setIssuedAt()
    .setExpirationTime(DURACION_TOKEN)
    .sign(config.clave);
}

/** Indica si el login está configurado (variables de entorno presentes). */
export function loginConfigurado(): boolean {
  return configuracion() !== null;
}

/** Middleware: solo deja pasar peticiones con un token válido en la cabecera Authorization. */
export async function requiereLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const config = configuracion();
  const cabecera = req.headers.authorization ?? '';
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : '';

  if (!config || !token) {
    res.status(401).json({ error: 'Necesitas iniciar sesión' });
    return;
  }

  try {
    await jwtVerify(token, config.clave, { issuer: EMISOR, algorithms: ['HS256'] });
    next();
  } catch {
    res.status(401).json({ error: 'Sesión no válida o caducada' });
  }
}
