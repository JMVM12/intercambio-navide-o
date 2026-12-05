# Intercambio Navideño — Documento de diseño

Fecha: 2026-12-05 · Autor: José + Claude

## 1. Intención y porqué

Una app web para organizar intercambios de regalos (amigo secreto) de forma más dinámica que el papelito en un bote. Tiene tres usos:

1. **Usarla de verdad esta Navidad** con amigos y familia (tiene que estar lista y funcionando en diciembre).
2. **Pieza de portafolio**: debe mostrar un stack completo y visible: frontend React, **backend propio desplegado en Render**, base de datos Supabase, login con Google, seguridad por usuario y una animación 3D llamativa.
3. **Que la pueda usar cualquier otra persona**: varios grupos independientes, sin depender de José.

## 2. Metas, no-metas y anti-metas

**Metas**
- Login con correo/contraseña y con Google.
- Crear un intercambio con rango de precio (mín. y máx., o solo máx.), editable después.
- Unirse por **código** o por **link** que ya lleva el código.
- Cada participante llena sus gustos y tallas para que su "amigo secreto" sepa qué regalarle.
- Sorteo aleatorio, justo, sin que a nadie le toque él mismo.
- Revelación con una **esfera de cristal 3D** con papelitos girando que luego muestra a quién te tocó.
- Fecha del intercambio + agregarla al calendario del teléfono.
- Panel "Mis intercambios".
- Diseño navideño: fondo claro, rojo y verde oscuros.

**No-metas (v1)**
- Pagos, compras o links de tiendas integrados.
- Chat entre participantes.
- App nativa (es web, responsive, se usa desde el celular).
- Exclusiones tipo "parejas no se pueden tocar entre sí".
- Notificaciones push/correo.

**Anti-metas (sería un fracaso aunque "funcione")**
- Que el **admin (o cualquiera) pueda ver quién le tocó a quién**. Solo cada persona ve su propia asignación, ni siquiera con herramientas del navegador.
- Que a alguien le toque él mismo, que a dos les toque la misma persona o que alguien quede sin asignar.
- Que el sorteo se pueda repetir hasta que salga "el que yo quiero".
- Que se vea como plantilla genérica: el diseño y la esfera son lo que vende el portafolio.
- Que cueste dinero mantenerla.

## 3. Restricciones

- **Costo $0**: planes gratis de Supabase y Render.
- Stack fijado por José: **React** (frontend), **Supabase** (BD + auth), **backend en Render**.
- El plan gratis de Render **se duerme** tras ~15 min sin uso y tarda ~50 s en despertar. El diseño debe esconder eso (ver §6.4).
- Debe funcionar bien en celular (es donde se va a usar).
- Idioma de la interfaz: español (México), precios en MXN.

## 4. Enfoques considerados

| Enfoque | Pros | Contras |
|---|---|---|
| AppSheet como backend + BD | Sin código de backend | Impone su propia UI (sin 3D ni diseño propio), la API es de pago, pesa poco en portafolio. **Descartado.** |
| A) Supabase + React, sorteo como función de Postgres, sin Render | Gratis, nunca se duerme, menos piezas | No hay "backend propio" que mostrar |
| **B) Supabase + backend Node/Express en Render + React** | Muestra un backend real desplegado; separa bien la lógica sensible | Render gratis se duerme; más código |

**Elegido: B**, por decisión de José: en un portafolio todos preguntan dónde está el backend.

## 5. Experiencia del usuario (flujo)

1. **Inicio / Login**: correo + contraseña o "Continuar con Google".
2. **Panel "Mis intercambios"**: tarjetas con nombre, fecha, estado (*Esperando participantes* / *Sorteado*), y dos botones: **Crear intercambio** y **Unirme con código**.
3. **Crear intercambio** (el creador es admin y también participa):
   - Nombre (ej. "Intercambio Primos 2026").
   - Rango de precio: máximo obligatorio, mínimo opcional (validación: mín < máx).
   - Fecha y hora del intercambio y lugar (opcionales aquí, se pueden poner después).
   - Al guardar se muestra el **código** (6 caracteres, sin letras confusas como O/0, I/1) y el **link** `https://<app>/unirse/ABC123`, con botones "Copiar" y "Compartir" (Web Share API en celular → WhatsApp).
4. **Unirse**: escribir el código o abrir el link. Si no hay sesión, se pide login y luego se regresa automáticamente al intercambio.
5. **Mis gustos** (por intercambio, se precarga con lo último que llenaste en otro):
   - Me gusta / intereses (texto libre, ej. "carros, café, Star Wars").
   - Tallas: camisa/playera, pantalón, calcetines/calzado, otra (texto corto cada una).
   - No me regales… (opcional).
   - Notas extra (opcional).
6. **Sala del intercambio (antes del sorteo)**: lista de participantes con indicador "ya llenó sus gustos ✓". El admin ve además: **Editar** (nombre, precios, fecha, lugar), **Quitar participante**, y **Hacer sorteo** (habilitado con 3+ personas). Si alguien no ha llenado sus gustos, se avisa pero no se bloquea.
7. **Sorteo**: el admin confirma ("Ya no se podrán unir más personas"). El backend genera todas las parejas de una vez.
8. **Revelación** (cada persona, la primera vez que entra después del sorteo): esfera de cristal 3D con papelitos dando vueltas → botón "Sacar mi papelito" → un papel sale, se desdobla y muestra el nombre → se muestran los gustos y tallas de esa persona y el rango de precio. Las siguientes veces se ve directo, con opción "Ver animación otra vez".
9. **Fecha y calendario**: si el intercambio no tiene fecha, al admin se le pregunta después del sorteo. Todos ven botones **Agregar a mi calendario** (.ics, funciona en iPhone y Android) y **Google Calendar**.
10. **Después del sorteo** el admin solo ve: participantes, quién ya vio su resultado, y **su propia** asignación. Puede seguir editando precio, fecha y lugar; no puede agregar ni quitar gente ni rehacer el sorteo.

## 6. Arquitectura

```
[React (Vite) — Render Static Site]
     │  login / sesión ───────────────► [Supabase Auth (correo + Google)]
     │  lecturas (con RLS) ───────────► [Supabase Postgres]
     │  acciones (JWT en header) ─────► [API Node/Express — Render Web Service]
                                              │ service role
                                              └──► [Supabase Postgres]
```

### 6.1 Reparto de responsabilidades
- **Frontend → Supabase directo**: login y **lecturas** (mis intercambios, participantes, mi asignación). Las protege RLS. Así la app carga rápido aunque Render esté dormido.
- **Frontend → Backend (Render)**: todas las **escrituras y la lógica sensible**: crear/editar intercambio, unirse por código, salir, quitar participante, guardar gustos, **sorteo**, marcar "revelado", generar el `.ics`. El frontend **no puede escribir** directo en las tablas (RLS sin políticas de insert/update/delete para usuarios).
- El backend valida el JWT de Supabase en cada petición (`supabase.auth.getUser(token)`), valida la entrada con **zod** y usa la *service role key* (solo existe en Render, nunca en el frontend).

### 6.2 Modelo de datos (Supabase Postgres)

```
profiles      id (=auth.users.id) PK, display_name, avatar_url, created_at
exchanges     id uuid PK, name, code char(6) UNIQUE, admin_id → profiles,
              min_price int NULL, max_price int NOT NULL, currency 'MXN',
              event_at timestamptz NULL, location text NULL,
              status 'open' | 'drawn', drawn_at, created_at
              CHECK (min_price IS NULL OR min_price < max_price)
participants  exchange_id, user_id  (PK compuesta), joined_at,
              has_wishlist bool (lo mantiene el backend)
wishlists     exchange_id, user_id (PK compuesta, FK → participants),
              likes text, dislikes text, size_shirt, size_pants,
              size_shoes_socks, size_other, notes, updated_at
assignments   exchange_id, giver_id, receiver_id, revealed_at NULL
              PK (exchange_id, giver_id), UNIQUE (exchange_id, receiver_id),
              CHECK (giver_id <> receiver_id)
```

- `profiles` se crea con un trigger al registrarse (toma nombre y foto de Google si existen).

### 6.3 Seguridad (RLS) — el corazón del "el admin no ve nada"
- `exchanges`: SELECT si eres participante de ese intercambio.
- `profiles`: SELECT de tu propio perfil y de quienes comparten algún intercambio contigo (para ver nombres y fotos).
- `participants`: SELECT de las filas de intercambios donde participas (quién está + "ya llenó gustos"). No contiene gustos.
- `wishlists`: SELECT **solo** tu propia fila (`user_id = auth.uid()`). Los gustos de otra persona solo se leen con la función `my_receiver_wishlist(exchange_id)` (SECURITY DEFINER) que hace join con `assignments` filtrando `giver_id = auth.uid()`. Va en tabla aparte porque RLS filtra filas, no columnas: si los gustos vivieran en `participants`, todo el grupo podría leerlos.
- `assignments`: SELECT **solo** donde `giver_id = auth.uid()`. Sin excepción para el admin.
- Ninguna tabla tiene políticas de escritura para `authenticated`; solo escribe el backend.
- Para el estado "quién ya vio su resultado", una función `exchange_reveal_status(exchange_id)` devuelve `user_id, has_revealed` sin `receiver_id`.

### 6.4 Esconder que Render se duerme
- Al abrir la app, el frontend hace `GET /health` en segundo plano para despertar el backend mientras el usuario ve el panel (que se lee directo de Supabase).
- Los botones de acción muestran estado de carga con mensaje navideño si la respuesta tarda ("Despertando a los duendes…").

### 6.5 Sorteo (backend)
1. Verifica que quien lo pide es el admin, que `status = 'open'` y que hay ≥ 3 participantes.
2. Baraja la lista con Fisher–Yates usando `crypto.randomInt` (aleatorio criptográfico).
3. Forma **un solo ciclo**: cada persona le regala a la siguiente y la última a la primera. Así nunca te tocas a ti mismo y nadie queda fuera ni repetido.
4. Guarda todo de forma **atómica** con una función de Postgres `apply_draw(exchange_id, pairs jsonb)` (llamada vía RPC con service role) que, en una transacción, vuelve a revisar `status = 'open'`, inserta las asignaciones y pone `status = 'drawn'`. Si dos clics llegan al mismo tiempo, solo uno gana.
5. El backend **no registra** las parejas en logs.

### 6.6 API (Express, prefijo `/api`)
| Método | Ruta | Quién |
|---|---|---|
| GET | `/health` | público |
| POST | `/exchanges` | usuario (se vuelve admin + participante) |
| PATCH | `/exchanges/:id` | admin (nombre, precios, fecha, lugar) |
| POST | `/exchanges/join` `{code}` | usuario (solo si `open`) |
| DELETE | `/exchanges/:id/participants/:userId` | admin, o uno mismo para salir; solo si `open` |
| PUT | `/exchanges/:id/wishlist` | participante |
| POST | `/exchanges/:id/draw` | admin |
| POST | `/exchanges/:id/reveal` | participante (marca `revealed_at`) |
| GET | `/exchanges/:id/calendar.ics` | participante |

Errores con JSON `{error, message}` en español; CORS limitado al dominio del frontend.

### 6.7 Esfera 3D
- **React Three Fiber + drei**. Esfera con `MeshPhysicalMaterial` (transmission, roughness bajo) para el cristal, base dorada/madera, nieve ligera.
- Papelitos: planos de colores (rojo, verde, crema) con rotación y movimiento circular dentro de la esfera, acelerando al "mezclar".
- Secuencia: mezcla (~3 s) → un papel sube y sale → transición a una tarjeta 2D que se desdobla con el nombre.
- Respeta `prefers-reduced-motion` (versión corta) y tiene botón "Saltar".
- Se carga con `lazy()` solo en la pantalla de revelación para que el resto de la app sea ligera.

### 6.8 Calendario
- Backend genera `.ics` (VEVENT con nombre del intercambio, fecha, lugar, rango de precio en la descripción y alarma un día antes).
- Link a Google Calendar armado en el frontend (`calendar.google.com/calendar/render?action=TEMPLATE&...`).
- Si no hay fecha, los botones aparecen deshabilitados con "El admin aún no pone la fecha".

## 7. Diseño visual
- Fondo claro crema `#FBF7F0`, rojo profundo `#8B1E2D`, verde pino `#1F4D3A`, acento dorado `#C9A227`, texto `#2B2B2B`.
- Tipografía: títulos con serif con carácter (Fraunces), texto en una sans legible (Inter).
- Detalles: ramas/estrellas sutiles en SVG, tarjetas tipo papel con sombra suave; nada recargado.
- Mobile-first; botones grandes.

## 8. Stack y estructura del repo

```
intercambio-navideno/
  frontend/   Vite + React + TypeScript, React Router, Tailwind CSS,
              @supabase/supabase-js, @react-three/fiber, @react-three/drei
  backend/    Node 20 + Express + TypeScript, zod, @supabase/supabase-js, ics
  supabase/   migrations/*.sql (tablas, RLS, triggers, funciones)
  docs/
```
- Monorepo en GitHub (público, para el portafolio) con README que explique la arquitectura y por qué el admin no puede ver las parejas.
- Despliegue: frontend como **Render Static Site** (no se duerme), backend como **Render Web Service**, ambos desde el mismo repo.
- Pruebas: unitarias del sorteo (Vitest: sin auto-asignaciones, todos dan y reciben una vez, con 3 a 50 personas) y de las rutas principales; un script SQL que verifique que un usuario no puede leer asignaciones ajenas.

## 9. Lo que José tiene que hacer (cuentas y llaves)
Claude no crea cuentas ni pega llaves secretas; José:
1. Crea el proyecto en Supabase y comparte la URL y la *anon key* (la *service role key* va directo a Render).
2. Crea el cliente OAuth en Google Cloud y lo conecta en Supabase → Auth → Google.
3. Crea cuenta en Render y conecta el repo de GitHub.

## 10. Decisiones que tomó Claude (José puede cambiarlas)
- Link de invitación además del código.
- Gustos guardados **por intercambio**, precargados con los últimos que llenaste.
- Mínimo 3 participantes para sortear.
- Sorteo en un solo ciclo (más simple y garantiza que nadie se queda fuera).
- Después del sorteo: no se puede unir nadie, ni quitar gente, ni rehacer el sorteo (v1).
- Lecturas directas a Supabase y escrituras por el backend, para que la app no se sienta lenta cuando Render duerme.
- Frontend también en Render (Static Site) para tener todo en un solo lugar.
- Nombre provisional: "Intercambio Navideño".

## 11. Pendiente para quien construya
- Detalle fino de la animación (tiempos, cantidad de papelitos, iluminación).
- Ilustraciones/íconos navideños.
- Textos exactos de la interfaz.
- Qué hacer si alguien se da de baja después del sorteo (v2: "rehacer sorteo" solo si nadie ha revelado).
