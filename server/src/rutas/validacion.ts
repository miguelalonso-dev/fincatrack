// Utilidades de validación compartidas por las rutas.

/** Los id son UUID: si el formato no es válido, ni siquiera consultamos la base de datos. */
export const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
