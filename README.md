# 🥑 FincaTrack

App fullstack para registrar los trabajos de una finca de aguacates (riego, abonado, poda y tratamiento; variedades Hass y Bacon).

- 🌐 **Web:** https://fincatrack-cyan.vercel.app
- 📋 **Trello:** https://trello.com/b/8V9lVwnz/fincatrack

## Tecnologías

- **Frontend:** React + TypeScript + Tailwind (Vite), en la carpeta `client`
- **Backend:** Express + TypeScript, en la carpeta `server`
- **Base de datos:** Postgres (Neon)
- **Despliegue:** Vercel (dos proyectos: web y API)
- **Pruebas:** Vitest + Supertest

## Funcionalidades

- Consultar los trabajos y las parcelas (público)
- Crear, editar y borrar trabajos (solo con sesión iniciada)
- Gestión de parcelas: añadir y borrar (no se puede borrar una parcela con trabajos)
- Filtros por tipo, variedad y parcela
- Resumen de trabajos del mes

## Base de datos

Dos tablas relacionadas (relación 1 a N: una parcela tiene muchos trabajos):

~~~text
parcelas                         trabajos
---------------------------      ---------------------------------
id          uuid  PK  <-------+  id            uuid  PK
nombre      varchar(50) UNIQUE |  tipo          text  (riego, abonado, poda, tratamiento)
variedad    text (Hass, Bacon) |  fecha         date
num_arboles integer            +- parcela_id    uuid  FK -> parcelas.id (ON DELETE RESTRICT)
creado_en   timestamptz           descripcion   varchar(300)
                                  creado_en / actualizado_en  timestamptz
~~~

- **Clave foránea:** cada trabajo pertenece a una parcela que existe; no se puede borrar una parcela con trabajos.
- **Normalización:** la variedad se guarda en la parcela, no repetida en cada trabajo.
- **Índices:** `fecha`, `tipo` y `parcela_id`, las columnas por las que se ordena y filtra.

### Migraciones

Los cambios de estructura están versionados en `server/src/datos/migraciones.ts`
(1 tabla trabajos, 2 tabla parcelas + clave foránea, 3 índices, 4 datos de ejemplo).
La tabla `migraciones` guarda cuáles se han aplicado, para no repetirlas.
Se aplican solas al arrancar la API, o a mano:

~~~powershell
cd server
npm run db:migrar
~~~

## Seguridad

- **Login con JWT:** solo el administrador puede modificar datos. La contraseña se guarda cifrada con scrypt y se compara en tiempo constante.
- **Fuerza bruta:** máximo 5 intentos de login fallidos cada 15 minutos por IP.
- **Rate limit:** máximo 100 peticiones cada 15 minutos por IP.
- **CORS:** solo la web de FincaTrack puede llamar a la API.
- **Cabeceras de seguridad** con Helmet y sin `X-Powered-By`.
- **Validación de datos:** tipos permitidos, fechas reales, longitudes máximas y cuerpos de 10 KB como máximo.
- **Inyección SQL:** las consultas usan parámetros; la base de datos tiene además sus propias restricciones (CHECK y longitudes).
- **Secretos fuera del código:** en variables de entorno (`.env` en local, panel de Vercel en producción).

## Cómo ejecutarlo en local

Necesitas tener instalado **Node.js** y **Git**.

### 1. Descargar el proyecto

~~~powershell
git clone https://github.com/miguelalonso-dev/fincatrack.git
cd fincatrack
~~~

### 2. Configurar el servidor

~~~powershell
cd server
npm install
~~~

Crea un archivo `server/.env` con:

~~~
ADMIN_USUARIO=tu_usuario
ADMIN_PASSWORD_HASH=...   (se genera con: npm run generar-hash -- "TuContraseña")
JWT_SECRET=...            (una clave aleatoria de al menos 32 caracteres)
DATABASE_URL=...          (opcional: sin ella los datos se guardan en memoria)
~~~

### 3. Arrancar el servidor (API)

~~~powershell
npm run dev
~~~

La API queda en http://localhost:3001/api/trabajos

### 4. Arrancar el cliente (web)

En **otra** ventana de PowerShell (deja la del servidor abierta):

~~~powershell
cd client
npm install
npm run dev
~~~

Abre http://localhost:5173 en el navegador.

> En local, Vite reenvía las peticiones `/api` al puerto 3001 mediante un proxy.

## Pruebas automáticas

~~~powershell
cd server
npm test
~~~

33 pruebas que comprueban el CRUD, el login, la validación de datos, las cabeceras de seguridad, CORS,
las parcelas y las migraciones (estas últimas contra un Postgres real en memoria con PGlite).

## Posibles mejoras

- Varios usuarios con roles
- Gráficas de trabajos por mes
- Pruebas automáticas del frontend
