-- =====================================================================================
-- Migración 5: recordatorio automático antes del cierre (NUEVO-07, momento 3)
--  * eventos.recordatorio_24h_enviado_en: marca de "ya se avisó", para no repetir el correo.
--  * Mover la fecha límite reinicia la marca (el aviso vuelve a ser posible).
--  * reclamar_eventos_por_cerrar(): la usa el cron. Marca y devuelve los eventos en UN solo
--    paso atómico: si dos ejecuciones se pisan, cada evento se reclama una sola vez.
--  * destinatarios_de_evento(): la lista de destinatarios SIN exigir sesión de admin, solo
--    para el rol service_role (el cron no tiene sesión). destinatarios_correo, que sí valida
--    admin, ahora la usa por dentro: la consulta vive en un solo lugar.
-- =====================================================================================

alter table public.eventos add column recordatorio_24h_enviado_en timestamptz;

-- Si el admin mueve la fecha límite, el recordatorio de la fecha anterior ya no vale.
create or replace function public.reiniciar_recordatorio_24h() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.fecha_limite is distinct from old.fecha_limite then
    new.recordatorio_24h_enviado_en := null;
  end if;
  return new;
end;
$$;

create trigger eventos_reiniciar_recordatorio
  before update of fecha_limite on public.eventos
  for each row execute function public.reiniciar_recordatorio_24h();

-- ---------- Destinatarios (consulta única) ----------
create or replace function public.destinatarios_de_evento(p_evento uuid, p_solo_pendientes boolean)
returns table (nombre text, correo text, pendientes integer)
language sql stable security definer set search_path = '' as $$
  with registrados as (
    select p.id, p.nombre, p.grupo_id, u.email::text as correo
    from public.participantes p join auth.users u on u.id = p.user_id
    where p.evento_id = p_evento
  ), conteo as (
    select r.id,
      (select count(*) from public.participantes c where c.grupo_id = r.grupo_id and c.user_id is not null)
      - (select count(*) from public.evaluaciones e where e.evaluador_id = r.id) as faltan
    from registrados r
  )
  select r.nombre, r.correo, c.faltan::integer
  from registrados r join conteo c on c.id = r.id
  where r.correo is not null and (not p_solo_pendientes or c.faltan > 0)
  order by r.nombre;
$$;

-- La versión para admins valida la sesión y delega. `create or replace` conserva sus permisos.
create or replace function public.destinatarios_correo(p_evento uuid, p_solo_pendientes boolean)
returns table (nombre text, correo text, pendientes integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.admin_de(p_evento) then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;
  return query select * from public.destinatarios_de_evento(p_evento, p_solo_pendientes);
end;
$$;

-- ---------- Eventos por cerrar (cron) ----------
-- Ventana de 36 h, no de 24: Vercel (plan gratis) corre el cron UNA vez al día. Con 36 h cada
-- evento cae en alguna ejecución y el aviso llega entre 12 y 36 h antes del cierre. Con 24 h,
-- un evento podía enterarse con minutos de margen (o no recibir aviso).
create or replace function public.reclamar_eventos_por_cerrar()
returns setof uuid
language sql security definer set search_path = '' as $$
  update public.eventos
     set recordatorio_24h_enviado_en = now()
   where fase = 'evaluacion'
     and fecha_limite > now()
     and fecha_limite <= now() + interval '36 hours'
     and recordatorio_24h_enviado_en is null
  returning id;
$$;

-- ---------- Permisos ----------
-- Solo el rol service_role (la secret key, que vive únicamente en el servidor).
revoke execute on function public.destinatarios_de_evento(uuid, boolean)
  from public, anon, authenticated;
revoke execute on function public.reclamar_eventos_por_cerrar()
  from public, anon, authenticated;
grant execute on function public.destinatarios_de_evento(uuid, boolean) to service_role;
grant execute on function public.reclamar_eventos_por_cerrar() to service_role;

-- Lo mínimo que el cron toca directo: leer el evento y dejar constancia en el historial
-- (actor_id queda vacío: lo hizo el sistema, no una persona). Explícito porque los proyectos
-- nuevos de Supabase ya no reparten GRANTs por defecto.
grant select on public.eventos to service_role;
grant insert on public.historial_acciones to service_role;
grant usage on all sequences in schema public to service_role;
