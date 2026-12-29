# Frontend — Churn & Retention Decision Engine

Interfaz Next.js para explorar el proyecto y enviar predicciones por HTTP a la
API de FastAPI.

## Requisitos

- Node.js 20.9 o superior.
- npm.
- API de FastAPI disponible en `http://localhost:8000`.

## Iniciar el frontend

Desde esta carpeta (`frontend/`), instala las dependencias una vez:

```powershell
npm ci
```

Configura la URL de FastAPI en la terminal:

```powershell
$env:NEXT_PUBLIC_API_URL = "http://localhost:8000"
npm run dev
```

Abre `http://localhost:3000`. Si no se define `NEXT_PUBLIC_API_URL`, la
aplicación usa `http://localhost:8000`.

## Comprobaciones

```powershell
npm run lint
npm run build
```

El navegador se comunica directamente con FastAPI. Para desarrollo local, la
API permite los orígenes `http://localhost:3000` y
`http://127.0.0.1:3000`.
