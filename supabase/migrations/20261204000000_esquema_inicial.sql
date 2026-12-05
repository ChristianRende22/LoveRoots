-- =====================================================================================
-- LoveRoots · Evaluación 360 · Esquema inicial (hito 1, con evaluaciones ya modeladas)
--
-- Idea central: la seguridad vive en la BASE DE DATOS, no en el front.
--   * RLS (Row Level Security) decide qué filas ve y toca cada usuario.
--   * Las acciones delicadas del participante (vincular carnet, aceptar aviso, enviar evaluación)
--     NO tienen permisos directos sobre las tablas: pasan por funciones RPC que validan todo
--     dentro de una transacción.
--   * UNIQUE y CHECK garantizan las reglas aunque alguien se salte la app (RF-11, RNF-09 a 14).
-- =====================================================================================

-- ---------- Tipos ----------
create type public.fase_evento as enum ('borrador', 'registro', 'evaluacion', 'cerrado');

-- ---------- Tablas ----------
-- Nota de FKs: se usa NO ACTION (el default) y no RESTRICT, porque NO ACTION se revisa al final
-- de la sentencia y deja que el ON DELETE CASCADE desde eventos borre todo sin chocar.

-- Admins y dueños (RF-03, NUEVO-06). Quien no está aquí es participante.
create table public.administradores (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  correo     text not null unique,
  carnet     char(8) not null unique check (carnet ~ '^[0-9]{8}$'),
  es_dueno   boolean not null default false,
  creado_en  timestamptz not null default now()
);

-- Un evento = un proceso de reclutamiento (NUEVO-04).
create table public.eventos (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null check (char_length(btrim(nombre)) between 1 and 120),
  fase          public.fase_evento not null default 'borrador',
  fecha_limite  timestamptz,
  creado_por    uuid references auth.users (id) on delete set null default auth.uid(),
  creado_en     timestamptz not null default now(),
  -- No se puede estar en Evaluación sin fecha límite (RF-24).
  constraint evaluacion_requiere_fecha check (fase <> 'evaluacion' or fecha_limite is not null)
);

create table public.grupos (
  id         uuid primary key default gen_random_uuid(),
  evento_id  uuid not null references public.eventos (id) on delete cascade,
  numero     integer not null check (numero >= 1),
  -- Líder del grupo, asignado por admins (NUEVO-09). FK se agrega abajo (referencia circular).
  lider_id   uuid,
  unique (evento_id, numero),
  unique (id, evento_id) -- permite FKs compuestas que garantizan "mismo evento"
);

create table public.participantes (
  id                    uuid primary key default gen_random_uuid(),
  evento_id             uuid not null references public.eventos (id) on delete cascade,
  grupo_id              uuid not null,
  carnet                char(8) not null check (carnet ~ '^[0-9]{8}$'),
  nombre                text not null check (char_length(btrim(nombre)) between 1 and 120),
  user_id               uuid references auth.users (id) on delete set null,
  vinculado_en          timestamptz,
  aviso_aceptado_en     timestamptz,
  creado_en             timestamptz not null default now(),
  -- RF-05: carnet y cuenta de Google únicos DENTRO de cada evento.
  unique (evento_id, carnet),
  unique (evento_id, user_id),
  unique (id, evento_id),
  -- El grupo debe ser del mismo evento que el participante.
  foreign key (grupo_id, evento_id) references public.grupos (id, evento_id)
);

alter table public.grupos
  add constraint grupos_lider_fk foreign key (lider_id, evento_id)
  references public.participantes (id, evento_id) on delete set null (lider_id);

-- RF-08, RF-11, RF-13: una evaluación por (evento, evaluador, evaluado), inmutable.
create table public.evaluaciones (
  id             uuid primary key default gen_random_uuid(),
  evento_id      uuid not null references public.eventos (id) on delete cascade,
  evaluador_id   uuid not null,
  evaluado_id    uuid not null,
  comunicacion      smallint not null check (comunicacion between 1 and 10),
  trabajo_equipo    smallint not null check (trabajo_equipo between 1 and 10),
  responsabilidad   smallint not null check (responsabilidad between 1 and 10),
  iniciativa        smallint not null check (iniciativa between 1 and 10),
  empatia           smallint not null check (empatia between 1 and 10),
  fortalezas     text not null check (char_length(btrim(fortalezas)) between 30 and 500),
  mejoras        text not null check (char_length(btrim(mejoras)) between 30 and 500),
  enviado_en     timestamptz not null default now(),
  unique (evento_id, evaluador_id, evaluado_id),
  foreign key (evaluador_id, evento_id) references public.participantes (id, evento_id),
  foreign key (evaluado_id, evento_id) references public.participantes (id, evento_id)
);

-- NUEVO-03: historial de acciones. Solo se inserta; nunca se edita ni se borra.
create table public.historial_acciones (
  id         bigint generated always as identity primary key,
  actor_id   uuid default auth.uid() references auth.users (id) on delete set null,
  evento_id  uuid references public.eventos (id) on delete set null,
  accion     text not null,
  detalle    jsonb not null default '{}'::jsonb,
  creado_en  timestamptz not null default now()
);

create index participantes_grupo_idx on public.participantes (grupo_id);
create index participantes_user_idx on public.participantes (user_id);
create index evaluaciones_evaluado_idx on public.evaluaciones (evaluado_id);
create index historial_evento_idx on public.historial_acciones (evento_id, creado_en desc);

-- ---------- Funciones de ayuda para RLS ----------
-- security definer + search_path fijo: corren con permisos del dueño de la función,
-- así RLS no entra en recursión al consultar administradores/participantes.

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.administradores a where a.user_id = auth.uid());
$$;

create or replace function public.es_dueno() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.administradores a where a.user_id = auth.uid() and a.es_dueno);
$$;

-- NUEVO-06 / RF-14: un admin que participó en un evento NO puede ver los datos de ese evento.
create or replace function public.participo_en(p_evento uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.participantes p
    where p.evento_id = p_evento and p.user_id = auth.uid()
  ) or exists (
    -- También por carnet: así aplica aunque haya entrado con otra cuenta de Google.
    select 1 from public.participantes p
    join public.administradores a on a.carnet = p.carnet
    where p.evento_id = p_evento and a.user_id = auth.uid()
  );
$$;

create or replace function public.admin_de(p_evento uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.es_admin() and not public.participo_en(p_evento);
$$;

-- ---------- Regla de fases en la BD (espejo de src/modules/eventos/domain/fase.ts) ----------
create or replace function public.validar_transicion_fase() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.fase is distinct from old.fase and not (
       (old.fase = 'borrador'   and new.fase = 'registro')
    or (old.fase = 'registro'   and new.fase in ('evaluacion', 'borrador'))
    or (old.fase = 'evaluacion' and new.fase = 'cerrado')
    or (old.fase = 'cerrado'    and new.fase = 'evaluacion')
  ) then
    raise exception 'TRANSICION_NO_PERMITIDA: % -> %', old.fase, new.fase using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger eventos_validar_fase
  before update of fase on public.eventos
  for each row execute function public.validar_transicion_fase();

-- RF-22: no se cambia de grupo a alguien que ya envió o recibió evaluaciones.
create or replace function public.bloquear_cambio_grupo_con_envios() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.grupo_id is distinct from old.grupo_id and exists (
    select 1 from public.evaluaciones e
    where e.evaluador_id = old.id or e.evaluado_id = old.id
  ) then
    raise exception 'GRUPO_BLOQUEADO_POR_ENVIOS' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger participantes_bloquear_grupo
  before update of grupo_id on public.participantes
  for each row execute function public.bloquear_cambio_grupo_con_envios();

-- ---------- RLS ----------
alter table public.administradores    enable row level security;
alter table public.eventos            enable row level security;
alter table public.grupos             enable row level security;
alter table public.participantes      enable row level security;
alter table public.evaluaciones       enable row level security;
alter table public.historial_acciones enable row level security;

-- administradores: cada quien se ve a sí mismo; los admins ven la lista; solo dueños escriben.
create policy admin_select on public.administradores for select to authenticated
  using (user_id = auth.uid() or public.es_admin());
create policy admin_write on public.administradores for all to authenticated
  using (public.es_dueno()) with check (public.es_dueno());

-- eventos: admins (sin conflicto) ven y editan; participantes ven sus eventos y los abiertos a registro.
create policy eventos_select on public.eventos for select to authenticated
  using (
    public.admin_de(id)
    or exists (select 1 from public.participantes p where p.evento_id = eventos.id and p.user_id = auth.uid())
    or fase in ('registro', 'evaluacion')
  );
create policy eventos_insert on public.eventos for insert to authenticated
  with check (public.es_admin() and fase = 'borrador'); -- todo evento nace en Borrador
create policy eventos_update on public.eventos for update to authenticated
  using (public.admin_de(id)) with check (public.admin_de(id));
-- RF-26: solo dueños eliminan eventos.
create policy eventos_delete on public.eventos for delete to authenticated
  using (public.es_dueno());

-- grupos y participantes: escritura solo admins del evento. Los participantes leen vía RPC.
create policy grupos_admin on public.grupos for all to authenticated
  using (public.admin_de(evento_id)) with check (public.admin_de(evento_id));
-- El participante ve SU grupo (para mostrar "Grupo 4" y saber quién es el líder).
create policy grupos_select_propio on public.grupos for select to authenticated
  using (exists (
    select 1 from public.participantes p where p.grupo_id = grupos.id and p.user_id = auth.uid()
  ));

create policy participantes_select on public.participantes for select to authenticated
  using (public.admin_de(evento_id) or user_id = auth.uid());
create policy participantes_insert on public.participantes for insert to authenticated
  with check (public.admin_de(evento_id));
create policy participantes_update on public.participantes for update to authenticated
  using (public.admin_de(evento_id)) with check (public.admin_de(evento_id));
-- RF-21: solo dueños eliminan participantes.
create policy participantes_delete on public.participantes for delete to authenticated
  using (public.es_dueno() and not public.participo_en(evento_id));

-- evaluaciones: NADIE inserta directo (solo la RPC enviar_evaluacion). Sin políticas de
-- update/delete = inmutables (RF-13). El participante ve solo las que él escribió.
create policy evaluaciones_select on public.evaluaciones for select to authenticated
  using (
    public.admin_de(evento_id)
    or evaluador_id in (select p.id from public.participantes p where p.user_id = auth.uid())
  );

-- historial: admins leen e insertan a su nombre; nadie edita ni borra.
create policy historial_select on public.historial_acciones for select to authenticated
  using (public.es_admin() and (evento_id is null or public.admin_de(evento_id)));
create policy historial_insert on public.historial_acciones for insert to authenticated
  with check (public.es_admin() and actor_id = auth.uid());

-- ---------- RPC del participante ----------
-- Todas: security definer (saltan RLS de forma CONTROLADA) y validan la sesión adentro.

-- RF-04: "¿Eres Ana López, Grupo 4?" antes de vincular.
create or replace function public.vista_previa_carnet(p_evento uuid, p_carnet text)
returns table (nombre text, grupo integer, ya_vinculado boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'NO_AUTENTICADO' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.eventos e where e.id = p_evento and e.fase in ('registro', 'evaluacion')) then
    raise exception 'EVENTO_NO_ACEPTA_REGISTRO' using errcode = 'P0001';
  end if;
  return query
    select p.nombre, g.numero, p.user_id is not null
    from public.participantes p join public.grupos g on g.id = p.grupo_id
    where p.evento_id = p_evento and p.carnet = p_carnet;
end;
$$;

-- RF-04, RF-05: vincula la cuenta de la sesión con el carnet, con bloqueo de fila.
create or replace function public.vincular_carnet(p_evento uuid, p_carnet text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_participante public.participantes%rowtype;
begin
  if auth.uid() is null then raise exception 'NO_AUTENTICADO' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.eventos e where e.id = p_evento and e.fase in ('registro', 'evaluacion')) then
    return 'EVENTO_NO_ACEPTA_REGISTRO';
  end if;

  -- FOR UPDATE: si dos personas confirman el mismo carnet a la vez, la segunda espera y ve el resultado.
  select * into v_participante from public.participantes
    where evento_id = p_evento and carnet = p_carnet for update;

  if not found then return 'CARNET_NO_ENCONTRADO'; end if;
  if v_participante.user_id = auth.uid() then return 'OK'; end if;
  if v_participante.user_id is not null then return 'CARNET_YA_VINCULADO'; end if;
  if exists (select 1 from public.participantes where evento_id = p_evento and user_id = auth.uid()) then
    return 'CUENTA_YA_VINCULADA';
  end if;

  update public.participantes
    set user_id = auth.uid(), vinculado_en = now()
    where id = v_participante.id;
  return 'OK';
end;
$$;

-- NUEVO-08: aceptar el aviso de privacidad (solo sobre la propia fila).
create or replace function public.aceptar_aviso_privacidad(p_evento uuid)
returns void
language sql security definer set search_path = '' as $$
  update public.participantes
    set aviso_aceptado_en = coalesce(aviso_aceptado_en, now())
    where evento_id = p_evento and user_id = auth.uid();
$$;

-- RF-07: compañeros registrados del grupo (sin carnet: el participante no lo necesita).
create or replace function public.mis_companeros(p_evento uuid)
returns table (participante_id uuid, nombre text, soy_yo boolean, ya_evaluado boolean)
language sql stable security definer set search_path = '' as $$
  with yo as (
    select p.id, p.grupo_id from public.participantes p
    where p.evento_id = p_evento and p.user_id = auth.uid()
  )
  select p.id, p.nombre, p.id = yo.id,
         exists (select 1 from public.evaluaciones e where e.evaluador_id = yo.id and e.evaluado_id = p.id)
  from public.participantes p join yo on p.grupo_id = yo.grupo_id
  where p.user_id is not null
  order by p.id <> yo.id, p.nombre;
$$;

-- RF-11: envío definitivo de UNA evaluación. Todo se valida aquí, en una transacción.
create or replace function public.enviar_evaluacion(
  p_evento uuid, p_evaluado uuid,
  p_comunicacion smallint, p_trabajo_equipo smallint, p_responsabilidad smallint,
  p_iniciativa smallint, p_empatia smallint,
  p_fortalezas text, p_mejoras text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_yo public.participantes%rowtype;
  v_evento public.eventos%rowtype;
begin
  if auth.uid() is null then raise exception 'NO_AUTENTICADO' using errcode = 'P0001'; end if;

  select * into v_evento from public.eventos where id = p_evento;
  -- RF-25: la fecha límite la valida el SERVIDOR con su propio reloj, no el celular.
  if not found or v_evento.fase <> 'evaluacion' or now() > v_evento.fecha_limite then
    return 'EVENTO_NO_ACEPTA_EVALUACIONES';
  end if;

  select * into v_yo from public.participantes where evento_id = p_evento and user_id = auth.uid();
  if not found then return 'NO_REGISTRADO'; end if;

  if not exists (
    select 1 from public.participantes p
    where p.id = p_evaluado and p.evento_id = p_evento
      and p.grupo_id = v_yo.grupo_id and p.user_id is not null
  ) then
    return 'EVALUADO_NO_VALIDO';
  end if;

  insert into public.evaluaciones (
    evento_id, evaluador_id, evaluado_id, comunicacion, trabajo_equipo, responsabilidad,
    iniciativa, empatia, fortalezas, mejoras
  ) values (
    p_evento, v_yo.id, p_evaluado, p_comunicacion, p_trabajo_equipo, p_responsabilidad,
    p_iniciativa, p_empatia, btrim(p_fortalezas), btrim(p_mejoras)
  );
  return 'OK';
exception
  when unique_violation then return 'YA_ENVIADA';
  when check_violation then return 'DATOS_INVALIDOS';
end;
$$;

-- ---------- RPC de admin ----------

-- NUEVO-05: importación en UNA transacción (si una fila falla, no entra ninguna).
-- p_filas: [{"carnet":"20230418","nombre":"Ana López","grupo":4}, ...]
create or replace function public.importar_participantes(p_evento uuid, p_filas jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_total integer;
begin
  if not public.admin_de(p_evento) then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.eventos where id = p_evento and fase in ('borrador', 'registro')) then
    raise exception 'FASE_NO_PERMITE_IMPORTAR' using errcode = 'P0001';
  end if;

  insert into public.grupos (evento_id, numero)
    select distinct p_evento, (f->>'grupo')::integer from jsonb_array_elements(p_filas) f
    on conflict (evento_id, numero) do nothing;

  insert into public.participantes (evento_id, grupo_id, carnet, nombre)
    select p_evento, g.id, f->>'carnet', btrim(f->>'nombre')
    from jsonb_array_elements(p_filas) f
    join public.grupos g on g.evento_id = p_evento and g.numero = (f->>'grupo')::integer;

  get diagnostics v_total = row_count;
  return v_total;
end;
$$;

-- ---------- Permisos de ejecución ----------
-- Por defecto Postgres deja ejecutar funciones a PUBLIC; se restringe a usuarios logueados.
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.vista_previa_carnet(uuid, text),
  public.vincular_carnet(uuid, text),
  public.aceptar_aviso_privacidad(uuid),
  public.mis_companeros(uuid),
  public.enviar_evaluacion(uuid, uuid, smallint, smallint, smallint, smallint, smallint, text, text),
  public.importar_participantes(uuid, jsonb),
  public.es_admin(), public.es_dueno(), public.participo_en(uuid), public.admin_de(uuid)
to authenticated;

-- El rol anon (sin login) no toca ninguna tabla.
revoke all on all tables in schema public from anon;
