# Intercambio Navideño

App web para organizar intercambios de regalos (amigo secreto): creas el intercambio con un rango de precio, invitas con un código o link, cada quien pone sus gustos y tallas, y el sorteo se revela con una esfera de cristal 3D. **Nadie, ni quien organiza, puede ver quién le tocó a quién.**

Demo sin cuenta: `/demo`.

## Arquitectura

```
React (Vite) ── Render Static Site
   │  login (correo / Google) ──────► Supabase Auth
   │  lecturas, protegidas por RLS ─► Supabase Postgres
   │  escrituras + sorteo (JWT) ────► API Node/Express ── Render Web Service
                                          │ service role
                                          └──► Supabase Postgres
```

- **Frontend** (`frontend/`): React 19, TypeScript, Tailwind, React Router, React Three Fiber para la esfera. Lee directo de Supabase para que cargue rápido aunque el backend gratuito de Render esté dormido; al abrir la app manda un ping para despertarlo.
- **Backend** (`backend/`): Express + zod. Valida el JWT de Supabase en cada petición y es el único que escribe en la base de datos. Hace el sorteo y genera el archivo `.ics` del calendario.
- **Base de datos** (`supabase/migrations/`): Postgres con Row Level Security.

### ¿Cómo se garantiza que el admin no vea las parejas?

1. La tabla `assignments` solo permite leer filas donde `giver_id = auth.uid()`. No hay excepción para el admin.
2. Los gustos viven en su propia tabla (`wishlists`), legible solo por su dueño. Para ver los de tu persona asignada existe la función `my_receiver_wishlist`, que cruza con tu asignación.
3. Ningún usuario puede escribir directo en las tablas; solo el backend (con la service role key, que nunca llega al navegador).
4. El backend no devuelve ni registra las parejas: la respuesta del sorteo es solo `{ status, participants }`.

### Sorteo

Fisher–Yates con `crypto.randomInt` y luego un **solo ciclo** (cada quien le regala al siguiente; el último al primero). Así nadie se toca a sí mismo y nadie queda fuera. Se guarda con la función `apply_draw` de Postgres, que bloquea la fila del intercambio: si el admin da doble clic, solo un sorteo gana.

## Correrlo en tu compu

```bash
# Backend
cd backend && cp .env.example .env   # llena las llaves
npm install && npm run dev            # http://localhost:3000
npm test                              # 24 pruebas

# Frontend
cd frontend && cp .env.example .env   # llena las llaves
npm install && npm run dev            # http://localhost:5173
```

## Puesta en marcha

### 1. Supabase
1. Crea un proyecto en [supabase.com](https://supabase.com).
2. **SQL Editor** → pega y ejecuta `supabase/migrations/0001_schema.sql` y luego `0002_grants.sql` (los proyectos nuevos no dan permisos automáticos).
3. (Opcional) Ejecuta `supabase/tests/rls_check.sql`: debe terminar con `OK: el admin solo ve su propia asignación…`.
4. **Authentication → URL Configuration**: *Site URL* = URL del frontend; en *Redirect URLs* agrega `https://TU-FRONTEND.onrender.com/**` y `http://localhost:5173/**`.
5. **Project Settings → API**: copia la URL, la `anon` key (frontend) y la `service_role` key (solo backend).

### 2. Login con Google
1. En [Google Cloud Console](https://console.cloud.google.com) → APIs y servicios → Credenciales → *Crear ID de cliente OAuth* (aplicación web).
2. *URI de redireccionamiento autorizado*: `https://TU-PROYECTO.supabase.co/auth/v1/callback`.
3. En Supabase → **Authentication → Providers → Google**: pega el Client ID y el Client Secret.

### 3. Render
1. Sube este repo a GitHub.
2. Render → **New → Blueprint** → elige el repo (usa `render.yaml`).
3. Llena las variables: en `intercambio-api` → `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGIN` (URL del frontend). En `intercambio-web` → `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` (URL del backend).
4. Vuelve a desplegar el frontend después de poner las variables (Vite las mete al compilar).

> El plan gratis de Render duerme el backend tras ~15 min sin uso; la primera acción después puede tardar ~50 s.
