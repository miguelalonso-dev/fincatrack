// Migraciones de la base de datos.
//
// Cada migración es un cambio en la estructura de la base de datos, con un número de versión.
// Se aplican en orden y una sola vez: la tabla `migraciones` guarda cuáles ya se han aplicado.
// Así la estructura de la base de datos queda documentada y versionada en GitHub, igual que el código.
//
// Se aplican solas al arrancar la API y también a mano con: npm run db:migrar
//
// REGLA: nunca se modifica una migración ya publicada. Si hay que cambiar algo, se añade una nueva.

export interface Migracion {
  version: number;
  nombre: string;
  /** Sentencias SQL, una por elemento. Se ejecutan todas dentro de una transacción. */
  sentencias: string[];
}

export const MIGRACIONES: Migracion[] = [
  {
    version: 1,
    nombre: 'crear tabla trabajos',
    // Estructura original (una sola tabla). Con IF NOT EXISTS no falla si ya existe.
    sentencias: [
      `CREATE TABLE IF NOT EXISTS trabajos (
        id             uuid PRIMARY KEY,
        tipo           text NOT NULL CHECK (tipo IN ('riego', 'abonado', 'poda', 'tratamiento')),
        variedad       text NOT NULL CHECK (variedad IN ('Hass', 'Bacon')),
        fecha          date NOT NULL,
        parcela        varchar(50) NOT NULL,
        descripcion    varchar(300) NOT NULL DEFAULT '',
        creado_en      timestamptz NOT NULL DEFAULT now(),
        actualizado_en timestamptz NOT NULL DEFAULT now()
      )`,
    ],
  },
  {
    version: 2,
    nombre: 'crear tabla parcelas y relacionarla con trabajos',
    sentencias: [
      // 1. Nueva tabla parcelas. El nombre es único y la variedad pertenece a la parcela.
      `CREATE TABLE IF NOT EXISTS parcelas (
        id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        nombre      varchar(50) NOT NULL UNIQUE,
        variedad    text NOT NULL CHECK (variedad IN ('Hass', 'Bacon')),
        num_arboles integer NOT NULL DEFAULT 0 CHECK (num_arboles BETWEEN 0 AND 10000),
        creado_en   timestamptz NOT NULL DEFAULT now()
      )`,
      // 2. Pasar a parcelas los bancales que ya había escritos en los trabajos (sin perder datos).
      //    Si un bancal aparecía con dos variedades, se queda con la del trabajo más antiguo.
      `INSERT INTO parcelas (nombre, variedad)
       SELECT DISTINCT ON (parcela) parcela, variedad
       FROM trabajos
       ORDER BY parcela, creado_en
       ON CONFLICT (nombre) DO NOTHING`,
      // 3. Clave foránea: cada trabajo apunta a su parcela.
      //    ON DELETE RESTRICT impide borrar una parcela que todavía tiene trabajos.
      `ALTER TABLE trabajos
       ADD COLUMN IF NOT EXISTS parcela_id uuid REFERENCES parcelas (id) ON DELETE RESTRICT`,
      // 4. Rellenar la clave foránea de los trabajos que ya existían.
      `UPDATE trabajos t SET parcela_id = p.id
       FROM parcelas p
       WHERE p.nombre = t.parcela AND t.parcela_id IS NULL`,
      // 5. A partir de ahora todo trabajo tiene que tener parcela.
      `ALTER TABLE trabajos ALTER COLUMN parcela_id SET NOT NULL`,
      // 6. Las columnas antiguas ya no hacen falta: el nombre y la variedad salen de la parcela
      //    (normalización: cada dato se guarda en un solo sitio).
      `ALTER TABLE trabajos DROP COLUMN IF EXISTS parcela`,
      `ALTER TABLE trabajos DROP COLUMN IF EXISTS variedad`,
    ],
  },
  {
    version: 3,
    nombre: 'indices para las consultas habituales',
    sentencias: [
      // La lista se ordena por fecha: el índice evita recorrer la tabla entera.
      `CREATE INDEX IF NOT EXISTS idx_trabajos_fecha ON trabajos (fecha DESC, creado_en DESC)`,
      // Postgres no crea índices en las claves foráneas automáticamente: lo hacemos nosotros.
      `CREATE INDEX IF NOT EXISTS idx_trabajos_parcela ON trabajos (parcela_id)`,
      // Filtro por tipo de trabajo.
      `CREATE INDEX IF NOT EXISTS idx_trabajos_tipo ON trabajos (tipo)`,
    ],
  },
  {
    version: 4,
    nombre: 'datos de ejemplo',
    sentencias: [
      // Los 4 bancales de la finca: 50 Hass y 50 Bacon.
      // Si el bancal ya existía con 0 árboles, se le pone el número de árboles.
      `INSERT INTO parcelas (nombre, variedad, num_arboles) VALUES
         ('Bancal 1', 'Hass', 25),
         ('Bancal 2', 'Bacon', 25),
         ('Bancal 3', 'Bacon', 25),
         ('Bancal 4', 'Hass', 25)
       ON CONFLICT (nombre) DO UPDATE SET num_arboles = EXCLUDED.num_arboles
       WHERE parcelas.num_arboles = 0`,
      // Trabajos de ejemplo, solo si la tabla está vacía (no toca datos reales).
      `INSERT INTO trabajos (id, tipo, fecha, parcela_id, descripcion)
       SELECT gen_random_uuid(), v.tipo, v.fecha::date, p.id, v.descripcion
       FROM (VALUES
         ('riego',       '2026-12-01', 'Bancal 1', 'Riego por goteo, 2 horas'),
         ('abonado',     '2026-12-03', 'Bancal 2', 'Abono orgánico, 5 kg por árbol'),
         ('poda',        '2026-12-05', 'Bancal 1', 'Poda de aclareo de ramas interiores'),
         ('tratamiento', '2026-12-08', 'Bancal 3', 'Tratamiento con cobre contra hongos')
       ) AS v (tipo, fecha, parcela, descripcion)
       JOIN parcelas p ON p.nombre = v.parcela
       WHERE NOT EXISTS (SELECT 1 FROM trabajos)`,
    ],
  },
];
