// Prueba las migraciones contra un Postgres de verdad (PGlite, en memoria),
// partiendo de la base de datos tal y como estaba antes de crear la tabla parcelas.
// Se ejecuta con: npm test

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();

// Sustituye el cliente de Neon por uno que habla con PGlite (misma forma de uso).
vi.mock('@neondatabase/serverless', () => {
  type Consulta = { text: string; params: unknown[] } & PromiseLike<unknown[]>;
  const crear = (text: string, params: unknown[]): Consulta => ({
    text,
    params,
    then: (ok, ko) => db.query(text, params).then((r) => r.rows as unknown[]).then(ok, ko),
  });
  return {
    neon: () => {
      const sql = (partes: TemplateStringsArray, ...valores: unknown[]) =>
        crear(partes.reduce((texto, parte, i) => `${texto}$${i}${parte}`), valores);
      sql.query = (text: string, params: unknown[] = []) => crear(text, params);
      sql.transaction = (consultas: Consulta[]) =>
        db.transaction(async (tx) => {
          for (const c of consultas) await tx.query(c.text, c.params);
        });
      return sql;
    },
  };
});

let almacen: typeof import('../src/datos/almacen.js');

beforeAll(async () => {
  // Estado de producción ANTES de esta mejora: una sola tabla con el nombre de la parcela en texto.
  await db.exec(`
    CREATE TABLE trabajos (
      id uuid PRIMARY KEY, tipo text NOT NULL, variedad text NOT NULL, fecha date NOT NULL,
      parcela varchar(50) NOT NULL, descripcion varchar(300) NOT NULL DEFAULT '',
      creado_en timestamptz NOT NULL DEFAULT now(), actualizado_en timestamptz NOT NULL DEFAULT now()
    );
    INSERT INTO trabajos (id, tipo, variedad, fecha, parcela, descripcion) VALUES
      (gen_random_uuid(), 'riego', 'Hass', '2026-12-01', 'Bancal 1', 'Riego'),
      (gen_random_uuid(), 'abonado', 'Bacon', '2026-12-03', 'Bancal 2', 'Abono'),
      (gen_random_uuid(), 'riego', 'Hass', '2026-12-10', 'Bancal 7', 'Prueba base de datos');
  `);
  process.env.DATABASE_URL = 'postgres://prueba';
  almacen = await import('../src/datos/almacen.js');
});

describe('Migraciones de la base de datos', () => {
  it('aplica las 4 migraciones la primera vez', async () => {
    expect(await almacen.migrar()).toEqual([1, 2, 3, 4]);
  });

  it('no repite nada la segunda vez', async () => {
    expect(await almacen.migrar()).toEqual([]);
  });

  it('no pierde ningún trabajo y cada uno queda en su parcela', async () => {
    const trabajos = await almacen.listarTrabajos();
    expect(trabajos).toHaveLength(3);
    const prueba = trabajos.find((t) => t.descripcion === 'Prueba base de datos')!;
    expect(prueba.parcela).toBe('Bancal 7');
    expect(prueba.variedad).toBe('Hass');
  });

  it('crea la tabla parcelas con los bancales que había', async () => {
    const nombres = (await almacen.listarParcelas()).map((p) => p.nombre);
    expect(nombres).toEqual(['Bancal 1', 'Bancal 2', 'Bancal 3', 'Bancal 4', 'Bancal 7']);
  });

  it('quita las columnas repetidas y crea la clave foránea y los índices', async () => {
    const columnas = await db.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns WHERE table_name = 'trabajos'`,
    );
    const nombres = columnas.rows.map((c) => c.column_name);
    expect(nombres).toContain('parcela_id');
    expect(nombres).not.toContain('parcela');
    expect(nombres).not.toContain('variedad');

    const indices = await db.query<{ indexname: string }>(`SELECT indexname FROM pg_indexes WHERE tablename = 'trabajos'`);
    expect(indices.rows.map((i) => i.indexname)).toEqual(
      expect.arrayContaining(['idx_trabajos_fecha', 'idx_trabajos_parcela', 'idx_trabajos_tipo']),
    );
  });

  it('la clave foránea impide borrar una parcela con trabajos', async () => {
    const bancal1 = (await almacen.listarParcelas()).find((p) => p.nombre === 'Bancal 1')!;
    expect(await almacen.eliminarParcela(bancal1.id)).toBe('tiene-trabajos');
    await expect(db.query('DELETE FROM parcelas WHERE id = $1', [bancal1.id])).rejects.toThrow();
  });

  it('no añade trabajos de ejemplo si ya había datos', async () => {
    expect(await almacen.contarTrabajos()).toBe(3);
  });
});
