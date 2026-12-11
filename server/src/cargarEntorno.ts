// Carga las variables secretas del archivo .env en local.
// Va en un archivo aparte y se importa el PRIMERO en index.ts, para que las variables
// existan antes de que el resto de módulos las lean. En Vercel se configuran en el panel.

try {
  process.loadEnvFile();
} catch {
  // Si no hay archivo .env no pasa nada.
}
