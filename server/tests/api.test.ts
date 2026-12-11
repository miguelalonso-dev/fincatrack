// Pruebas automáticas de la API: funcionalidad y seguridad.
// Se ejecutan con: npm test

import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

const PASSWORD = 'ContraseñaDeLosTests2026';
let app: Express;
let token: string;

const trabajoValido = {
  tipo: 'riego',
  variedad: 'Hass',
  fecha: '2026-12-10',
  parcela: 'Bancal de prueba',
  descripcion: 'Creado por los tests',
};

beforeAll(async () => {
  // Configuración solo para los tests (en memoria, sin base de datos real).
  const { crearHashPassword } = await import('../src/seguridad/autenticacion.js');
  process.env.ADMIN_USUARIO = 'tester';
  process.env.ADMIN_PASSWORD_HASH = crearHashPassword(PASSWORD);
  process.env.JWT_SECRET = 'secreto-de-los-tests-con-mas-de-32-caracteres';
  // Vacías (no borradas) para que el archivo .env no las rellene: los tests nunca tocan la base de datos real.
  process.env.DATABASE_URL = '';
  process.env.POSTGRES_URL = '';
  app = (await import('../src/index.js')).default;

  const respuesta = await request(app).post('/api/login').send({ usuario: 'tester', password: PASSWORD });
  token = respuesta.body.token;
});

describe('Funcionalidad', () => {
  it('la API está viva', async () => {
    const r = await request(app).get('/api/salud');
    expect(r.status).toBe(200);
    expect(r.body.estado).toBe('ok');
  });

  it('lista los trabajos de ejemplo', async () => {
    const r = await request(app).get('/api/trabajos');
    expect(r.status).toBe(200);
    expect(r.body.length).toBeGreaterThanOrEqual(4);
  });

  it('filtra por tipo', async () => {
    const r = await request(app).get('/api/trabajos?tipo=poda');
    expect(r.body.every((t: { tipo: string }) => t.tipo === 'poda')).toBe(true);
  });

  it('crea, edita y borra un trabajo con sesión', async () => {
    const auth = { Authorization: `Bearer ${token}` };

    const creado = await request(app).post('/api/trabajos').set(auth).send(trabajoValido);
    expect(creado.status).toBe(201);
    expect(creado.body.parcela).toBe('Bancal de prueba');

    const editado = await request(app)
      .put(`/api/trabajos/${creado.body.id}`)
      .set(auth)
      .send({ ...trabajoValido, descripcion: 'Editado' });
    expect(editado.status).toBe(200);
    expect(editado.body.descripcion).toBe('Editado');

    const borrado = await request(app).delete(`/api/trabajos/${creado.body.id}`).set(auth);
    expect(borrado.status).toBe(204);

    const despues = await request(app).get(`/api/trabajos/${creado.body.id}`);
    expect(despues.status).toBe(404);
  });
});

describe('Seguridad: login', () => {
  it('rechaza una contraseña incorrecta', async () => {
    const r = await request(app).post('/api/login').send({ usuario: 'tester', password: 'mala' });
    expect(r.status).toBe(401);
    expect(r.body.token).toBeUndefined();
  });

  it('no deja crear sin sesión', async () => {
    const r = await request(app).post('/api/trabajos').send(trabajoValido);
    expect(r.status).toBe(401);
  });

  it('no deja borrar sin sesión', async () => {
    const lista = await request(app).get('/api/trabajos');
    const r = await request(app).delete(`/api/trabajos/${lista.body[0].id}`);
    expect(r.status).toBe(401);
  });

  it('rechaza un token falso', async () => {
    const r = await request(app)
      .post('/api/trabajos')
      .set('Authorization', 'Bearer eyJhbGciOiJub25lIn0.eyJzdWIiOiJ4In0.')
      .send(trabajoValido);
    expect(r.status).toBe(401);
  });
});

describe('Seguridad: datos de entrada', () => {
  const auth = () => ({ Authorization: `Bearer ${token}` });

  it('rechaza un tipo que no existe', async () => {
    const r = await request(app).post('/api/trabajos').set(auth()).send({ ...trabajoValido, tipo: 'DROP TABLE' });
    expect(r.status).toBe(400);
  });

  it('rechaza una fecha imposible', async () => {
    const r = await request(app).post('/api/trabajos').set(auth()).send({ ...trabajoValido, fecha: '2026-02-31' });
    expect(r.status).toBe(400);
  });

  it('rechaza textos demasiado largos', async () => {
    const r = await request(app).post('/api/trabajos').set(auth()).send({ ...trabajoValido, parcela: 'A'.repeat(51) });
    expect(r.status).toBe(400);
  });

  it('rechaza cuerpos de más de 10 KB', async () => {
    const r = await request(app)
      .post('/api/trabajos')
      .set(auth())
      .send({ ...trabajoValido, descripcion: 'x'.repeat(20_000) });
    expect(r.status).toBe(413);
  });

  it('rechaza JSON mal formado', async () => {
    const r = await request(app)
      .post('/api/trabajos')
      .set(auth())
      .set('Content-Type', 'application/json')
      .send('{roto');
    expect(r.status).toBe(400);
  });

  it('ignora campos extra como el id', async () => {
    const r = await request(app).post('/api/trabajos').set(auth()).send({ ...trabajoValido, id: 'inventado' });
    expect(r.status).toBe(201);
    expect(r.body.id).not.toBe('inventado');
    await request(app).delete(`/api/trabajos/${r.body.id}`).set(auth());
  });
});

describe('Seguridad: cabeceras y CORS', () => {
  it('no revela que usa Express', async () => {
    const r = await request(app).get('/api/salud');
    expect(r.headers['x-powered-by']).toBeUndefined();
  });

  it('envía cabeceras de seguridad', async () => {
    const r = await request(app).get('/api/salud');
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    expect(r.headers['strict-transport-security']).toBeDefined();
  });

  it('no da permiso CORS a webs ajenas', async () => {
    const r = await request(app).get('/api/trabajos').set('Origin', 'https://web-maliciosa.com');
    expect(r.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('sí da permiso CORS a nuestra web', async () => {
    const r = await request(app).get('/api/trabajos').set('Origin', 'https://fincatrack-cyan.vercel.app');
    expect(r.headers['access-control-allow-origin']).toBe('https://fincatrack-cyan.vercel.app');
  });
});
