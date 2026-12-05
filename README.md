# LoveRoots · Evaluación 360

App de evaluación entre compañeros para la fase 3 del reclutamiento de LoveRoots. Reemplaza el Google Form.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript estricto · Tailwind CSS 4 · Supabase (Auth con Google, Postgres con RLS) · Vercel · Vitest + Testing Library · pgTAP.

Spec: Notion (DB Requerimientos). Diseños: `design/stitch/` y su revisión en `design/REVISION-STITCH.md`.

---

## 1. Cómo correrlo

### Opción A: todo en tu PC, sin Google ni nube (recomendado para probar)

Necesitas Node.js 22+ y Docker Desktop abierto. Supabase corre en Docker con las migraciones y datos demo (`supabase/seed.sql`).

```powershell
npm install
npx supabase start
copy .env.example .env.local
npx supabase status
```

Del `status`, copia la **API URL** y la **Publishable key** a `.env.local` (`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Luego:

```powershell
npm run dev
```

Abre http://localhost:3000, despliega **"Entrar (solo desarrollo)"** y usa una cuenta demo (contraseña `loveroots123`):

| Cuenta                 | Qué es                                                                       |
| ---------------------- | ---------------------------------------------------------------------------- |
| `dueno@loveroots.test` | Dueño: eventos, participantes, administradores, eliminar                     |
| `admin@loveroots.test` | Admin normal (se agregó por correo; al entrar se enlaza su cuenta)           |
| `ana@loveroots.test`   | Participante ya vinculada al Grupo 1                                         |
| `luis@loveroots.test`  | Participante sin vincular: prueba el primer ingreso con el carnet `20230112` |

Ese login existe **solo** con `npm run dev` y Supabase local (`shared/config/login-desarrollo.ts`). En producción no aparece y su server action se niega.

Otros comandos útiles: `npx supabase db reset` (borra todo y recarga el seed), `npx supabase stop`, Studio en http://127.0.0.1:54323. Sin variables de Gmail, los correos se imprimen en la terminal de `npm run dev`.

### Opción B: con el proyecto de Supabase en la nube y Google

### Requisitos

- Node.js 22 o más nuevo (`node -v`)
- Una cuenta de Supabase y un proyecto creado
- Docker Desktop, solo si quieres correr los tests de base de datos en local

### Pasos

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Crea tu archivo de entorno y llénalo con los datos de Supabase (Project Settings > API):
   ```bash
   cp .env.example .env.local
   ```
3. Conecta la CLI de Supabase con tu proyecto y sube el esquema (tablas, RLS y funciones):
   ```bash
   npx supabase login
   npx supabase link --project-ref TU_PROJECT_REF
   npm run db:push
   ```
4. Activa Google en Supabase: Authentication > Providers > Google. Pega el Client ID y el Secret de Google Cloud Console. En Google Cloud, la "Authorized redirect URI" es `https://TU_PROJECT_REF.supabase.co/auth/v1/callback`.
5. En Supabase, Authentication > URL Configuration, agrega `http://localhost:3000/auth/callback` (y luego la URL de Vercel) a "Redirect URLs".
6. Crea al primer dueño. Entra una vez con Google a la app, copia tu `id` de Authentication > Users y corre en el SQL Editor:
   ```sql
   insert into public.administradores (user_id, correo, carnet, es_dueno)
   values ('TU_USER_ID', 'tu-correo@gmail.com', '12345678', true);
   ```
7. Levanta la app:
   ```bash
   npm run dev
   ```

### Scripts

| Script             | Qué hace                                                        |
| ------------------ | --------------------------------------------------------------- |
| `npm run dev`      | Servidor de desarrollo en http://localhost:3000                 |
| `npm run build`    | Build de producción (lo mismo que corre Vercel)                 |
| `npm run check`    | typecheck + lint + formato + tests. Correrlo antes de cada push |
| `npm test`         | Tests unitarios y de componentes (Vitest)                       |
| `npm run db:test`  | Tests de base de datos con pgTAP (necesita Docker)              |
| `npm run db:push`  | Sube las migraciones nuevas al proyecto de Supabase             |
| `npm run db:types` | Regenera los tipos de TypeScript desde la base real             |
| `npm run format`   | Formatea todo con Prettier                                      |

---

## 2. Estructura de carpetas

Organizada **por módulo de negocio** (eventos, participantes...) y, dentro de cada módulo, **por capa**. Es una arquitectura por capas ("Clean Architecture" ligera) adaptada a Next.js.

```
src/
├── app/                      # Next.js: SOLO rutas, pantallas y server actions (capa de presentación)
│   ├── login/                #   Login con Google + aviso de navegador de Instagram
│   ├── auth/                 #   callback de OAuth y cerrar sesión
│   ├── (participante)/       #   registro (carnet), privacidad, inicio
│   └── admin/                #   eventos, fases, importación de participantes
│
├── modules/                  # El negocio, separado por módulo
│   └── participantes/
│       ├── domain/           #   Reglas puras: Carnet, validación de importación, interfaces de repositorio
│       ├── application/      #   Casos de uso: VincularCuenta, ImportarParticipantes...
│       ├── infrastructure/   #   Supabase y lectores de archivos (detalles técnicos)
│       └── ui/               #   Textos y componentes propios del módulo
│
├── server/                   # Composition Root (arma los casos de uso) y guardias de autorización
├── shared/                   # Lo que usan todos: componentes base, Supabase client, Result, fechas
├── test/                     # Fakes en memoria para los tests
└── proxy.ts                  # (antes middleware) refresca la sesión y protege rutas

supabase/
├── migrations/               # Esquema, RLS, triggers y funciones RPC (la seguridad real)
└── tests/database/           # Tests pgTAP de las reglas críticas
```

**Regla de dependencias** (la flecha apunta hacia adentro):

```
app  ->  application  ->  domain  <-  infrastructure
```

- `domain` no importa nada de Next, React ni Supabase. ESLint lo bloquea (`eslint.config.mjs`).
- `application` solo conoce interfaces del dominio.
- `infrastructure` implementa esas interfaces con Supabase.
- `app` pide los casos de uso ya armados a `server/contenedor.ts`.

**Por qué así y no todo en `app/`:** si la regla "carnet de 8 dígitos" vive dentro de un `page.tsx`, no se puede probar sin levantar Next y termina copiada en tres pantallas. Separado, el dominio se prueba en milisegundos y la regla vive en un solo archivo.

**Trade-off:** hay más archivos que en un proyecto "todo en app/". Para una app de este tamaño se justifica porque tiene reglas de negocio reales (fases, unicidad, anonimato) y la vamos a defender. No hay más capas que esas cuatro.

---

## 3. Patrones de diseño: dónde, qué problema resuelven y por qué

| Patrón                                                    | Dónde                                                                                              | Smell que evita                                                                         | Por qué este y no otro                                                                                                                                                                                                                         |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Value Object**                                          | `participantes/domain/carnet.ts`                                                                   | _Primitive Obsession_: el carnet como `string` suelto, validado (o no) en cada pantalla | Si tienes un `Carnet`, ya es válido: el constructor es privado y `Carnet.crear()` valida. Una regla, un lugar                                                                                                                                  |
| **State**                                                 | `eventos/domain/fase.ts`                                                                           | _Switch Statements_ repetidos: `if (fase === 'registro' \|\| ...)` regados por la app   | Cada fase responde qué permite y a qué fase puede pasar. Una fase nueva = un objeto nuevo (Open/Closed). Se usaron objetos literales y no clases con herencia: para reglas que son booleanos es igual de State con menos código                |
| **Repository**                                            | `*/domain/*-repository.ts` + `*/infrastructure/supabase-*`                                         | Acoplamiento a Supabase dentro de la lógica de negocio                                  | Los casos de uso dependen de una interfaz (Dependency Inversion). En tests se usa una versión en memoria (`src/test/fakes.ts`)                                                                                                                 |
| **Data Mapper**                                           | `supabase-evento-repository.ts` (`aEvento`)                                                        | Que el formato de la base (snake_case, fechas string) se filtre a toda la app           | Si cambia una columna, cambia un archivo                                                                                                                                                                                                       |
| **Command / Use Case**                                    | `*/application/*.ts` (clases con `ejecutar`)                                                       | _Fat Controller_: lógica de negocio metida en el server action                          | Cada acción del negocio es una clase que se prueba sin Next ni Supabase                                                                                                                                                                        |
| **Strategy + Simple Factory**                             | `participantes/infrastructure/lectores/`                                                           | `if (ext === 'csv') {...} else if (ext === 'xlsx') {...}` creciendo                     | CSV y Excel son estrategias intercambiables; `elegirLector` escoge por extensión. Agregar `.ods` = una clase                                                                                                                                   |
| **Composition Root + Dependency Injection**               | `src/server/contenedor.ts`                                                                         | `new SupabaseAlgo()` regado por las pantallas                                           | Un solo lugar sabe qué implementación va con cada interfaz. DI "a mano": un framework de DI aquí sería sobreingeniería                                                                                                                         |
| **Result** (en vez de excepciones para errores esperados) | `shared/domain/result.ts`                                                                          | Errores de negocio escondidos en `try/catch`                                            | El tipo de error es un union de strings: el compilador obliga a manejar cada caso, y `ui/mensajes.ts` tiene que tener un texto para cada uno                                                                                                   |
| **Adapter (Ports & Adapters)**                            | `notificaciones/domain/correo.ts` + `infrastructure/gmail-smtp-enviador.ts`, `consola-enviador.ts` | Lógica de avisos amarrada a nodemailer/Gmail                                            | Los casos de uso hablan con `EnviadorCorreo`. Cambiar a Resend = otro adaptador; una Simple Factory (`fabrica-enviador.ts`) elige Gmail o consola según las variables                                                                          |
| **Template Method**                                       | `notificaciones/application/enviar-avisos.ts`                                                      | _Duplicated Code_ entre "aviso de apertura" y "recordar a pendientes"                   | El flujo (validar, buscar destinatarios, enviar uno por uno, contar fallos, historial) vive en la clase base; cada aviso solo define a quién y qué plantilla. Alternativa: Strategy por composición, más flexible pero más piezas para 2 casos |
| **Data Access Layer**                                     | `server/guardias.ts`, `obtenerUsuarioActual`                                                       | Revisar la sesión distinto en cada página                                               | Una función valida sesión y rol. Cada server action la llama, porque un server action es un endpoint público                                                                                                                                   |

**SOLID, en concreto:**

- **S**: `PrevisualizarCarnet` y `VincularCuenta` son dos clases; cambian por razones distintas.
- **O**: fases y lectores de archivos se extienden agregando, sin editar quien los usa.
- **L**: cualquier `EventoRepository` (Supabase o en memoria) sirve igual a los casos de uso; los tests lo prueban.
- **I**: los repositorios exponen solo lo que los casos de uso necesitan.
- **D**: `application` depende de interfaces de `domain`, nunca de Supabase.

**Lecturas vs escrituras (CQRS ligero):** las escrituras van SIEMPRE por un caso de uso. Las lecturas para mostrar una pantalla (`participantes/infrastructure/consultas.ts`, `resultados/infrastructure/consultas.ts`) van directo a la base, porque no tienen reglas: un caso de uso que solo hace `return repo.leer()` sería ceremonia.

---

## 4. Seguridad: dónde vive cada regla

La seguridad real está en **Postgres**, no en el front. La app valida para dar buenos mensajes; la base valida para que nadie se la salte llamando la API directo.

| Regla                                                 | Cómo se garantiza en la base                                                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Carnet de 8 dígitos (RF-05)                           | `CHECK (carnet ~ '^[0-9]{8}$')`                                                                                    |
| Carnet y cuenta únicos por evento (RF-05)             | `UNIQUE (evento_id, carnet)` y `UNIQUE (evento_id, user_id)`                                                       |
| Una evaluación por persona, definitiva (RF-11, RF-13) | `UNIQUE (evento, evaluador, evaluado)`; sin políticas de UPDATE/DELETE; insert solo por la RPC `enviar_evaluacion` |
| Fecha límite (RF-25)                                  | La RPC compara con `now()` del servidor, no con el reloj del celular                                               |
| Orden de fases (NUEVO-01)                             | Trigger `validar_transicion_fase`                                                                                  |
| Anonimato (RF-14)                                     | El participante solo lee las evaluaciones que él escribió                                                          |
| Admin que participó no ve el evento (NUEVO-06)        | Función `admin_de(evento)` en las políticas RLS                                                                    |
| Solo dueños eliminan (RF-21, RF-26)                   | Políticas `delete` con `es_dueno()`                                                                                |
| No cambiar de grupo con envíos (RF-22)                | Trigger `bloquear_cambio_grupo_con_envios`                                                                         |

Todo esto está probado en `supabase/tests/database/reglas_y_rls.test.sql` (28 pruebas).

**Riesgos conocidos:**

- `vista_previa_carnet` muestra nombre y grupo de un carnet a cualquier usuario logueado mientras el registro está abierto. Es lo que pide el diseño ("¿Eres Ana López, Grupo 4?"), pero permite adivinar carnets. Mitigación posible: límite de intentos por usuario.
- La llave publicable de Supabase es pública por diseño. Nunca se usa la `service_role` en la app.

---

## 5. Accesibilidad (arreglos sobre el export de Stitch)

Aplicados una sola vez en `src/shared/ui/` y `globals.css`:

- Bordes de controles en `#6B7280` (4.8:1). Stitch usaba `#E5E7EB` (1.24:1).
- La nota elegida lleva borde oscuro de 2px y negrita, no solo color.
- Checkbox nativo con `accent-color` oscuro (check visible).
- Foco visible global con `:focus-visible`.
- Escala 1 a 10 con radios nativos en `fieldset` (se usa con flechas del teclado).
- Texto siempre `#1F2937` / `#4B5563` sobre pastel. Nunca blanco.

---

## 6. Estado por hito

**Hito 1 (7 a 18 dic), hecho en esta base:** login con Google, aviso de navegador interno, registro con carnet en dos pasos, aviso de privacidad, inicio con el grupo, admin de eventos, cambio de fase, importación CSV/Excel con vista previa. Esquema completo con RLS.

**Agregado con los diseños v2:** crear/editar evento (descripción, fecha del PDF), stepper de fases con confirmación, eliminar evento (dueño, escribiendo el nombre), administradores (dueño) con historial, participantes (buscar sin tildes, agregar, editar, cambiar grupo si no hay envíos, marcar líder, eliminar), correos por Gmail (apertura automática con `after()` y botón "Recordar a pendientes"), errores de carnet con correo de contacto, estados vacíos del participante, aviso de 24 h, aviso de spam. Migración `20261205000000_admins_participantes_correo.sql`.

**Pendiente del hito 1:** aviso 3 automático (24 h antes) y aviso 2 (compañero nuevo) por correo: necesitan un cron (Vercel Cron o pg_cron). El de apertura es "best effort": si falla, se usa el botón.

**Hito 2, hecho:** formulario de evaluación (5 criterios 1 a 10, guía de escala, 2 comentarios de 30 a 500 caracteres) con borrador local en el navegador, confirmación antes de enviar, envío único e inmutable por la RPC `enviar_evaluacion`, progreso "X de N" en Inicio.

**Hito 3, hecho:** pestañas Completitud (por grupo y quién tiene pendientes), Resultados (por participante, filtro por grupo, vista por persona con comentarios y autor), Ranking por grupo (empates comparten puesto, autoevaluación fuera del promedio) y export CSV (resumen y detalle) que queda en el historial. Los cálculos son funciones puras en `src/modules/resultados/domain` (probadas sin base). El CSV va con BOM para que Excel lea tildes y protege contra inyección de fórmulas (`=`, `+`, `-`, `@` al inicio).

**Pendiente:** entrega de PDF por grupo (NUEVO-09, sin aprobar) y avisos automáticos por cron.
