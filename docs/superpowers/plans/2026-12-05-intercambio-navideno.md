# Intercambio Navideño — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web de intercambios navideños con login (correo/Google), crear/unirse por código o link, gustos y tallas, sorteo secreto, revelación con esfera 3D y calendario.

**Architecture:** React (Vite) lee directo de Supabase con RLS; todas las escrituras pasan por una API Express en Render que valida el JWT de Supabase y usa la service role. El sorteo se aplica atómicamente con la función `apply_draw` de Postgres.

**Tech Stack:** Vite 6 + React 19 + TS + React Router 7 + Tailwind 3 + @react-three/fiber 9 / drei 10 · Node 20 + Express 4 + zod + ics · Supabase (Postgres + Auth) · Vitest.

**Spec:** `docs/superpowers/specs/2026-12-05-intercambio-navideno-design.md`

## Global Constraints
- Interfaz en español (México); precios enteros en MXN.
- Código de 6 caracteres del alfabeto `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- Mínimo 3 participantes para sortear; `max_price` obligatorio, `min_price` opcional y `< max_price`.
- Ninguna política RLS de escritura para `authenticated`; la service role key solo vive en el backend.
- `assignments` solo legible donde `giver_id = auth.uid()`; el backend nunca registra parejas en logs.
- Colores: crema `#FBF7F0`, rojo `#8B1E2D`, verde `#1F4D3A`, dorado `#C9A227`, texto `#2B2B2B`. Fuentes Fraunces + Inter.
- Costo $0: Render free (static site + web service), Supabase free.

## Review Focus
1. Dos clics simultáneos en "Hacer sorteo" → solo uno aplica; el otro recibe 409.
2. Unirse con código en minúsculas o con espacios → se normaliza y funciona.
3. Unirse a un intercambio ya sorteado o al que ya perteneces → 409 claro / idempotente.
4. Admin intenta salir de su propio intercambio → 400 (el admin no puede salir).
5. Link `/unirse/:code` sin sesión → login → regresa al link y se une.

---

### Task 1: Esquema Supabase
**Files:** Create `supabase/migrations/0001_schema.sql`, `supabase/tests/rls_check.sql`
**Produces:** tablas `profiles, exchanges, participants, wishlists, assignments`; trigger `handle_new_user`; funciones `apply_draw(p_exchange uuid, p_pairs jsonb) returns void`, `my_receiver_wishlist(p_exchange uuid)`, `my_assignment(p_exchange uuid)`, `exchange_reveal_status(p_exchange uuid)`, helper `is_member(p_exchange uuid) returns bool`.
- [ ] Escribir migración según spec §6.2–6.3; `apply_draw` lanza `'already_drawn'` si `status <> 'open'` (con `FOR UPDATE`).
- [ ] `rls_check.sql`: simula dos usuarios con `set local request.jwt.claims` y comprueba que B no ve la asignación de A.
- [ ] Commit.

### Task 2: Backend núcleo — sorteo, códigos, .ics
**Files:** `backend/src/draw.ts`, `backend/src/code.ts`, `backend/src/ics.ts`, tests en `backend/test/`.
**Produces:** `makeDraw(ids: string[]): {giver_id,receiver_id}[]` (lanza si < 3), `generateCode(): string`, `normalizeCode(s: string): string`, `buildIcs(ex: {id,name,event_at,location,min_price,max_price}): string`.
- [ ] Tests: para n=3..50, cada id da y recibe una vez, nunca a sí mismo, un solo ciclo; n<3 lanza; código cumple alfabeto; `normalizeCode(' ab c12 ') === 'ABC12'`; ics contiene `BEGIN:VEVENT`, nombre y `TRIGGER:-P1D`.
- [ ] Implementar (Fisher–Yates con `crypto.randomInt`; ciclo i → i+1).
- [ ] `npm test` pasa. Commit.

### Task 3: Backend API
**Files:** `backend/src/app.ts` (`createApp(deps)`), `backend/src/auth.ts`, `backend/src/routes/exchanges.ts`, `backend/src/repo.ts` (interfaz `Repo` + implementación Supabase), `backend/src/server.ts`, `backend/test/api.test.ts` (con `Repo` falso + supertest).
**Rutas:** las de spec §6.6. Errores `{error, message}`; códigos: 400 validación, 401 sin token, 403 no admin/no miembro, 404 no existe, 409 estado.
- [ ] Tests de rutas: crear (valida min<max), join normaliza código e idempotente, join a sorteado 409, draw no-admin 403, draw <3 400, draw doble 409, admin no puede salir 400, wishlist requiere miembro, ics requiere miembro.
- [ ] Implementar. `npm test` y `npm run build` pasan. Commit.

### Task 4: Frontend base
**Files:** `frontend/` Vite + Tailwind; `src/lib/supabase.ts`, `src/lib/api.ts` (`api<T>(path, init)` con JWT, despierta `/health`), `src/auth/AuthProvider.tsx`, páginas `Login`, `Dashboard`, `CreateExchange`, `JoinExchange`, `ExchangeRoom`, `WishlistForm`, `src/components/*`.
- [ ] Rutas: `/login`, `/`, `/crear`, `/unirse`, `/unirse/:code`, `/i/:id`, `/i/:id/gustos`, `/i/:id/revelar`. Rutas protegidas guardan `redirectTo` en sessionStorage.
- [ ] `npm run build` pasa. Commit.

### Task 5: Revelación 3D y calendario
**Files:** `src/reveal/SnowGlobe.tsx`, `src/reveal/RevealPage.tsx`, `src/lib/calendar.ts` (`googleCalendarUrl(ex)`).
- [ ] Esfera `MeshPhysicalMaterial` (transmission 1, roughness 0.05), 40 papelitos, fases `idle → mixing (3 s) → drawing → revealed`; `prefers-reduced-motion` salta a revealed; botón "Saltar"; carga con `lazy()`.
- [ ] Al revelar: `POST /reveal`, muestra nombre, gustos (`my_receiver_wishlist`), rango y botones de calendario.
- [ ] `npm run build` pasa. Commit.

### Task 6: Despliegue y docs
**Files:** `render.yaml` (web service `backend`, static site `frontend` con rewrite `/* → /index.html`), `.env.example` en ambos, `README.md` con arquitectura y pasos de Supabase/Google/Render.
- [ ] Commit.
