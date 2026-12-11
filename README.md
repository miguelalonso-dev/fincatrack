# 🥑 FincaTrack

App fullstack para registrar los trabajos de una finca de aguacates (riego, abonado, poda y tratamiento; variedades Hass y Bacon).

- 🌐 **Web:** https://fincatrack-cyan.vercel.app
- 📋 **Trello:** https://trello.com/b/8V9lVwnz/fincatrack

## Tecnologías

- **Frontend:** React + TypeScript + Tailwind (Vite), en la carpeta `client`
- **Backend:** Express + TypeScript, en la carpeta `server`
- **Despliegue:** Vercel (dos proyectos: web y API)

## Funcionalidades

- CRUD completo de trabajos (GET, POST, PUT, DELETE)
- Filtros por tipo y variedad
- Resumen de trabajos del mes

## Cómo ejecutarlo en local

Necesitas tener instalado **Node.js** y **Git**.

### 1. Descargar el proyecto

~~~powershell
git clone https://github.com/miguelalonso-dev/fincatrack.git
cd fincatrack
~~~

### 2. Arrancar el servidor (API)

En una ventana de PowerShell:

~~~powershell
cd server
npm install
npm run dev
~~~

La API queda en http://localhost:3001/api/trabajos

### 3. Arrancar el cliente (web)

En **otra** ventana de PowerShell (deja la del servidor abierta):

~~~powershell
cd client
npm install
npm run dev
~~~

Abre http://localhost:5173 en el navegador.

> En local, Vite reenvía las peticiones `/api` al puerto 3001 mediante un proxy.

## Limitaciones

Los datos se guardan en memoria: al reiniciar el servidor vuelven los datos de ejemplo. La siguiente mejora sería conectar una base de datos.