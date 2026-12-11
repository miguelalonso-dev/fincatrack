// Aplica a mano las migraciones pendientes en la base de datos de DATABASE_URL.
// Uso: npm run db:migrar   (necesita DATABASE_URL en el archivo .env)

import '../src/cargarEntorno.js';
import { migrar, tipoAlmacen } from '../src/datos/almacen.js';

if (tipoAlmacen !== 'postgres') {
  console.error('No hay DATABASE_URL en el .env: no hay base de datos que migrar.');
  process.exit(1);
}

const aplicadas = await migrar();
console.log(
  aplicadas.length === 0
    ? 'La base de datos ya estaba al día.'
    : `Migraciones aplicadas: ${aplicadas.join(', ')}`,
);
