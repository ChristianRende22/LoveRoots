-- =====================================================================================
-- Migración 6: aviso por registro tardío (NUEVO-07, momento 2)
-- Cuando alguien se registra en un grupo donde otros ya habían completado sus evaluaciones,
-- a esos compañeros les queda una evaluación pendiente (RF-20). Se les avisa por correo,
-- pero AGRUPADO: no un correo por persona que llega, sino uno solo con "hay N nuevos".
--
--  * avisos_registro_tardio: cola de avisos. vincular_carnet anota ahí a quién avisar.
--  * vincular_carnet: igual que antes, y además llena la cola.
--  * reclamar_avisos_registro_tardio(): la usa el cron. Vacía la cola y devuelve un renglón
--    por destinatario, ya agrupado. Solo para service_role.
-- =====================================================================================

-- Una fila = "avisar a `destinatario_id` de que `nuevo_id` se registró en su grupo".
create table public.avisos_registro_tardio (
  evento_id       uuid not null references public.eventos (id) on delete cascade,
  destinatario_id uuid not null references public.participantes (id) on delete cascade,
  nuevo_id        uuid not null references public.participantes (id) on delete cascade,
  creado_en       timestamptz not null default now(),
  primary key (destinatario_id, nuevo_id)
);
create index avisos_registro_tardio_evento_idx on public.avisos_registro_tardio (evento_id);

-- Sin políticas ni permisos de tabla: nadie la toca por la API. Escribe vincular_carnet y la
-- lee reclamar_avisos_registro_tardio, ambas security definer.
alter table public.avisos_registro_tardio enable row level security;
revoke all on public.avisos_registro_tardio from public, anon, authenticated;

-- ---------- vincular_carnet: lo mismo de siempre + anotar a quién avisar ----------
create or replace function public.vincular_carnet(p_evento uuid, p_carnet text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_participante public.participantes%rowtype;
  v_registrados_antes integer;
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

  -- NUEVO-07, momento 2. Compañeros ya registrados del grupo, SIN contar a quien llega.
  select count(*) into v_registrados_antes from public.participantes c
    where c.grupo_id = v_participante.grupo_id and c.user_id is not null and c.id <> v_participante.id;

  -- Se avisa a quien ya había completado (envió tantas evaluaciones como registrados había)
  -- o a quien ya tiene un aviso sin enviar (así varios registros seguidos se suman en un solo
  -- correo en vez de perderse). Si la evaluación aún no abrió, nadie ha completado nada.
  insert into public.avisos_registro_tardio (evento_id, destinatario_id, nuevo_id)
  select p_evento, r.id, v_participante.id
  from public.participantes r
  where r.grupo_id = v_participante.grupo_id
    and r.user_id is not null
    and r.id <> v_participante.id
    and (
      (select count(*) from public.evaluaciones e where e.evaluador_id = r.id) >= v_registrados_antes
      or exists (select 1 from public.avisos_registro_tardio a where a.destinatario_id = r.id)
    )
  on conflict do nothing;

  return 'OK';
end;
$$;

-- ---------- Cola -> correos (cron) ----------
-- Vacía la cola SIEMPRE (un solo DELETE atómico: dos ejecuciones a la vez no duplican avisos)
-- pero solo devuelve a quien aún vale la pena avisar: el evento sigue en Evaluación, no ha
-- pasado la fecha límite, y a la persona de verdad le sigue faltando algo.
create or replace function public.reclamar_avisos_registro_tardio()
returns table (evento_id uuid, nombre text, correo text, nuevos integer, pendientes integer)
language sql security definer set search_path = '' as $$
  with tomados as (
    -- `where true`: Supabase bloquea por la API un DELETE sin WHERE (extensión de seguridad), y
    -- aquí se quiere vaciar TODA la cola a propósito.
    delete from public.avisos_registro_tardio where true returning destinatario_id, nuevo_id
  ), agrupados as (
    select t.destinatario_id, count(*)::integer as nuevos from tomados t group by t.destinatario_id
  ), calculados as (
    select p.evento_id, p.nombre, u.email::text as correo, a.nuevos,
      ((select count(*) from public.participantes c where c.grupo_id = p.grupo_id and c.user_id is not null)
       - (select count(*) from public.evaluaciones e where e.evaluador_id = p.id))::integer as pendientes
    from agrupados a
    join public.participantes p on p.id = a.destinatario_id
    join auth.users u on u.id = p.user_id
    join public.eventos ev on ev.id = p.evento_id
    where ev.fase = 'evaluacion' and ev.fecha_limite > now() and u.email is not null
  )
  select c.evento_id, c.nombre, c.correo, c.nuevos, c.pendientes
  from calculados c
  where c.pendientes > 0
  order by c.nombre;
$$;

-- ---------- Permisos ----------
revoke execute on function public.reclamar_avisos_registro_tardio() from public, anon, authenticated;
grant execute on function public.reclamar_avisos_registro_tardio() to service_role;
