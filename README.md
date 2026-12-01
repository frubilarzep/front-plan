# front-plan

Frontend en React + TypeScript + Vite. Consume la API de [back-plan](https://github.com/frubilarzep/back-plan).

## Requisitos

- Node.js 20+

## Puesta en marcha

```bash
npm install
cp .env.example .env   # ajusta VITE_API_URL si el backend no está en localhost:8000
npm run dev
```

La app queda en http://localhost:5173 y muestra el estado del backend (`/api/health/`).

## Scripts

- `npm run dev`: servidor de desarrollo
- `npm run build`: build de producción en `dist/`
- `npm run lint`: linter
