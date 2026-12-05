-- =====================================================================================
-- Migración 2 (hito 1, diseños Stitch v2)
--  * Evento: descripción opcional y fecha límite de entrega del PDF.
--  * Administradores identificados por CORREO (el dueño los agrega antes de que entren).
--  * RPC para editar, agregar y eliminar participantes, y asignar líder.
--  * RPC para obtener destinatarios de correo (los correos viven en auth.users).
-- Se agrega como migración nueva (no se edita la inicial) por si la inicial ya se aplicó.
-- =====================================================================================

-- ---------- Eventos ----------
alter table public.eventos
  add column descripcion text check (descripcion is null or char_length(descripcion) <= 500),
  add column fecha_limite_pdf timestamptz;

-- ---------- Administradores por correo ----------
-- Antes la llave era user_id, pero un admin recién agregado todavía no tiene cuenta
-- (nunca ha entrado). Ahora la identidad es el correo de Google; user_id se completa al entrar.
update public.administradores set correo = lower(btrim(correo));

alter table public.administradores drop constraint administradores_pkey;
alter table public.administradores drop constraint administradores_user_id_fkey;
alter table public.administradores
  add column id uuid not null default gen_random_uuid() primary key,
  add column nombre text,
  add column agregado_por uuid default auth.uid() references auth.users (id) on delete set null,
  alter column user_id drop not null,
  add constraint administradores_user_id_key unique (user_id),
  add constraint administradores_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null,
  add constraint administradores_correo_minusculas check (correo = lower(btrim(correo)));

-- Correo verificado del JWT. Con Google como ÚNICO proveedor, el correo siempre viene verificado.
-- (Si algún día se activa email/contraseña, esto hay que revisarlo.)
create or replace function public.mi_correo() returns text
language sql stable set search_path = '' as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.administradores a
    where a.user_id = auth.uid() or (a.correo = public.mi_correo() and public.mi_correo() <> '')
  );
$$;

create or replace function public.es_dueno() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.administradores a
    where a.es_dueno and (a.user_id = auth.uid() or (a.correo = public.mi_correo() and public.mi_correo() <> ''))
  );
$$;

create or replace function public.participo_en(p_evento uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.participantes p
    where p.evento_id = p_evento and p.user_id = auth.uid()
  ) or exists (
    -- NUEVO-06: también por carnet, aunque haya participado con otra cuenta de Google.
    select 1 from public.participantes p
    join public.administradores a on a.carnet = p.carnet
    where p.evento_id = p_evento
      and (a.user_id = auth.uid() or (a.correo = public.mi_correo() and public.mi_correo() <> ''))
  );
$$;

-- Los dueños agregan y quitan ADMINS. Los dueños solo se gestionan por SQL (evita quedarse sin dueños).
drop policy admin_write on public.administradores;
create policy admin_insert on public.administradores for insert to authenticated
  with check (public.es_dueno() and not es_dueno);
create policy admin_delete on public.administradores for delete to authenticated
  using (public.es_dueno() and not es_dueno);

-- Al entrar, el admin "reclama" su fila: se guarda su user_id y su nombre de Google.
create or replace function public.registrar_ingreso_admin(p_nombre text) returns void
language sql security definer set search_path = '' as $$
  update public.administradores
    set user_id = coalesce(user_id, auth.uid()),
        nombre  = coalesce(nombre, nullif(btrim(p_nombre), ''))
    where correo = public.mi_correo() and public.mi_correo() <> ''
      and (user_id is null or user_id = auth.uid());
$$;

-- ---------- Historial: guardar también el correo de quien hizo la acción ----------
alter table public.historial_acciones add column actor_correo text default public.mi_correo();

-- ---------- Participantes (RF-21, RF-22, NUEVO-09) ----------

-- Agregar (p_id null) o editar (p_id) un participante. SECURITY INVOKER: corre con los permisos
-- del admin que la llama, así RLS sigue aplicando. Crea el grupo si no existe.
create or replace function public.guardar_participante(
  p_evento uuid, p_id uuid, p_carnet text, p_nombre text, p_grupo integer
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_grupo uuid;
  v_id uuid;
  v_actual public.participantes%rowtype;
begin
  if not public.admin_de(p_evento) then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;
  if exists (select 1 from public.eventos where id = p_evento and fase = 'cerrado') then
    raise exception 'EVENTO_CERRADO' using errcode = 'P0001';
  end if;

  insert into public.grupos (evento_id, numero) values (p_evento, p_grupo)
    on conflict (evento_id, numero) do nothing;
  select id into v_grupo from public.grupos where evento_id = p_evento and numero = p_grupo;

  if p_id is null then
    insert into public.participantes (evento_id, grupo_id, carnet, nombre)
      values (p_evento, v_grupo, p_carnet, btrim(p_nombre))
      returning id into v_id;
  else
    select * into v_actual from public.participantes where id = p_id and evento_id = p_evento;
    if not found then raise exception 'NO_ENCONTRADO' using errcode = 'P0001'; end if;
    -- RF-21: un carnet ya vinculado no se cambia directo (un dueño elimina y se vuelve a agregar).
    if v_actual.user_id is not null and v_actual.carnet <> p_carnet then
      raise exception 'CARNET_VINCULADO' using errcode = 'P0001';
    end if;
    update public.participantes
      set carnet = p_carnet, nombre = btrim(p_nombre), grupo_id = v_grupo
      where id = p_id
      returning id into v_id;
  end if;
  return v_id;
end;
$$;

-- RF-21: solo un dueño elimina, y se descarta todo lo que la persona dio y recibió.
-- SECURITY DEFINER porque las evaluaciones no tienen política de DELETE (nadie más puede borrarlas).
create or replace function public.eliminar_participante(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_evento uuid;
begin
  select evento_id into v_evento from public.participantes where id = p_id;
  if v_evento is null then raise exception 'NO_ENCONTRADO' using errcode = 'P0001'; end if;
  if not public.es_dueno() or public.participo_en(v_evento) then
    raise exception 'NO_AUTORIZADO' using errcode = 'P0001';
  end if;
  delete from public.evaluaciones where evaluador_id = p_id or evaluado_id = p_id;
  update public.grupos set lider_id = null where lider_id = p_id;
  delete from public.participantes where id = p_id;
end;
$$;

-- NUEVO-09: el líder es del grupo del participante (no se puede poner a alguien de otro grupo).
create or replace function public.asignar_lider(p_participante uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_grupo uuid;
begin
  select grupo_id into v_grupo from public.participantes where id = p_participante;
  if v_grupo is null then raise exception 'NO_ENCONTRADO' using errcode = 'P0001'; end if;
  update public.grupos set lider_id = p_participante where id = v_grupo;
  if not found then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;
end;
$$;

-- Lista para la pantalla "Participantes" (con datos calculados que la tabla sola no tiene).
create or replace function public.listar_participantes_admin(p_evento uuid)
returns table (
  id uuid, carnet text, nombre text, grupo integer, vinculado boolean, es_lider boolean, tiene_envios boolean
)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.carnet::text, p.nombre, g.numero, p.user_id is not null, g.lider_id = p.id,
         exists (select 1 from public.evaluaciones e where e.evaluador_id = p.id or e.evaluado_id = p.id)
  from public.participantes p
  join public.grupos g on g.id = p.grupo_id
  where p.evento_id = p_evento
  order by g.numero, p.nombre;
$$;

-- ---------- Correos (NUEVO-07) ----------
-- Destinatarios: solo participantes registrados (el correo es el de su cuenta de Google).
-- SECURITY DEFINER porque auth.users no es accesible desde la API. Se valida admin_de adentro.
create or replace function public.destinatarios_correo(p_evento uuid, p_solo_pendientes boolean)
returns table (nombre text, correo text, pendientes integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.admin_de(p_evento) then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;
  return query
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
end;
$$;

-- ---------- Permisos ----------
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.mi_correo(),
  public.registrar_ingreso_admin(text),
  public.guardar_participante(uuid, uuid, text, text, integer),
  public.eliminar_participante(uuid),
  public.asignar_lider(uuid),
  public.listar_participantes_admin(uuid),
  public.destinatarios_correo(uuid, boolean),
  -- se re-otorgan porque el revoke de arriba también las toca
  public.vista_previa_carnet(uuid, text),
  public.vincular_carnet(uuid, text),
  public.aceptar_aviso_privacidad(uuid),
  public.mis_companeros(uuid),
  public.enviar_evaluacion(uuid, uuid, smallint, smallint, smallint, smallint, smallint, text, text),
  public.importar_participantes(uuid, jsonb),
  public.es_admin(), public.es_dueno(), public.participo_en(uuid), public.admin_de(uuid)
to authenticated;
