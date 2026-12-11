# FincaTrack

Registro de los trabajos de una finca de aguacates (variedades **Hass** y **Bacon**):
riego, abonado, poda y tratamiento.

## Estructura

```
client/   Frontend: Vite + React + TypeScript + Tailwind CSS
server/   API REST: Express + TypeScript (datos en memoria)
```

## Puesta en marcha

Hace falta Node.js 20 o superior. Abre dos terminales:

```bash
# Terminal 1: API en http://localhost:3001
cd server
npm install
npm run dev

# Terminal 2: cliente en http://localhost:5173
cd client
npm install
npm run dev
```

En desarrollo, Vite reenvía las peticiones a `/api` hacia el servidor, así que desde
el cliente basta con hacer `fetch('/api/trabajos')`.

## API

Base: `/api/trabajos`

| Método | Ruta                 | Descripción                                  | Respuesta     |
| ------ | -------------------- | -------------------------------------------- | ------------- |
| GET    | `/api/trabajos`      | Lista los trabajos (filtros `?tipo=&variedad=`) | 200           |
| GET    | `/api/trabajos/:id`  | Devuelve un trabajo                          | 200 / 404     |
| POST   | `/api/trabajos`      | Crea un trabajo                              | 201 / 400     |
| PUT    | `/api/trabajos/:id`  | Sustituye los datos de un trabajo            | 200 / 400 / 404 |
| DELETE | `/api/trabajos/:id`  | Borra un trabajo                             | 204 / 404     |

Cuerpo para POST y PUT:

```json
{
  "tipo": "riego",
  "variedad": "Hass",
  "fecha": "2026-12-11",
  "parcela": "Bancal 1",
  "descripcion": "Riego por goteo, 2 horas"
}
```

- `tipo`: `riego`, `abonado`, `poda` o `tratamiento`
- `variedad`: `Hass` o `Bacon`
- `fecha`: formato `AAAA-MM-DD`
- `parcela`: obligatoria
- `descripcion`: opcional

Los errores de validación devuelven `400` con `{ "error": "...", "detalles": ["..."] }`.

> Los datos se guardan en memoria: al reiniciar el servidor se pierden y se vuelven
> a cargar cuatro trabajos de ejemplo.
