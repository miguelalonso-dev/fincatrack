// Genera el hash de una contraseña para la variable ADMIN_PASSWORD_HASH.
// Uso: npm run generar-hash -- "MiContraseñaSegura"

import { crearHashPassword } from '../src/seguridad/autenticacion.js';

const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Escribe una contraseña de al menos 12 caracteres: npm run generar-hash -- "TuContraseña"');
  process.exit(1);
}
console.log(crearHashPassword(password));
