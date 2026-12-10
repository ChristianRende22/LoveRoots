-- NUEVO-09: entrega de un PDF por grupo.
--  * El PDF se pide en fase Registro y antes de eventos.fecha_limite_pdf (sin fecha = no se pide).
--  * Solo el líder del grupo sube. El líder lo elige el grupo (reclamar_liderazgo / ceder_liderazgo);
--    un admin siempre puede reasignarlo (asignar_lider, ya existente).
--  * Archivos en un bucket privado. Ruta: {evento_id}/{grupo_id}/{uuid}.pdf
--  * Un PDF vigente por grupo; las versiones reemplazadas quedan como historial sin archivo.

-- ---------- Funciones de ayuda (security definer: RLS no entra en recursión) ----------

-- La ruta viene del cliente: un valor que no sea uuid no debe romper la política, solo no coincidir.
create or replace function public.uuid_o_nulo(p text) returns uuid
language plpgsql immutable set search_path = '' as $$
begin
  return p::uuid;
exception when others then
  return null;
end;
$$;

create or replace function public.es_de_grupo(p_evento uuid, p_grupo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.participantes p
    where p.user_id = auth.uid() and p.evento_id = p_evento and p.grupo_id = p_grupo
  );
$$;

create or replace function public.es_lider_de_grupo(p_evento uuid, p_grupo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.grupos g
    join public.participantes p on p.id = g.lider_id
    where g.id = p_grupo and g.evento_id = p_evento and p.user_id = auth.uid()
  );
$$;

-- Se puede entregar: evento en Registro, con fecha límite del PDF puesta y sin vencer.
create or replace function public.entrega_abierta(p_evento uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.eventos e
    where e.id = p_evento and e.fase = 'registro'
      and e.fecha_limite_pdf is not null and now() <= e.fecha_limite_pdf
  );
$$;

-- ---------- Tabla de entregas (una fila por versión subida) ----------

create table public.entregas_grupo (
  id              uuid primary key default gen_random_uuid(),
  evento_id       uuid not null references public.eventos (id) on delete cascade,
  grupo_id        uuid not null,
  subido_por      uuid references public.participantes (id) on delete set null,
  -- null cuando la versión ya fue reemplazada y su archivo se borró del bucket.
  storage_path    text,
  nombre_original text not null check (char_length(nombre_original) between 1 and 255),
  tamano_bytes    integer not null check (tamano_bytes > 0 and tamano_bytes <= 10485760),
  vigente         boolean not null default true,
  creado_en       timestamptz not null default now(),
  foreign key (grupo_id, evento_id) references public.grupos (id, evento_id) on delete cascade
);

-- Garantiza un solo PDF vigente por grupo, aunque dos subidas lleguen a la vez.
create unique index entregas_grupo_vigente_uq on public.entregas_grupo (grupo_id) where vigente;
create index entregas_grupo_evento_idx on public.entregas_grupo (evento_id, grupo_id, creado_en desc);

alter table public.entregas_grupo enable row level security;

-- Leen los integrantes del grupo y los admins del evento. Nadie escribe directo: solo registrar_entrega.
create policy entregas_select on public.entregas_grupo for select to authenticated
  using (public.es_de_grupo(evento_id, grupo_id) or public.admin_de(evento_id));

revoke all on public.entregas_grupo from authenticated, anon;
grant select on public.entregas_grupo to authenticated;

-- ---------- Líder elegido por el grupo ----------

-- "Quiero ser líder": gana quien llega primero. El UPDATE condicionado es atómico,
-- así que si dos personas confirman a la vez, la segunda recibe YA_HAY_LIDER.
create or replace function public.reclamar_liderazgo(p_evento uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid;
  v_grupo uuid;
  v_numero integer;
begin
  select p.id, p.grupo_id into v_yo, v_grupo
    from public.participantes p
    where p.evento_id = p_evento and p.user_id = auth.uid();
  if v_yo is null then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.eventos where id = p_evento and fase = 'registro') then
    raise exception 'FUERA_DE_FASE' using errcode = 'P0001';
  end if;

  update public.grupos set lider_id = v_yo
    where id = v_grupo and lider_id is null
    returning numero into v_numero;
  if not found then raise exception 'YA_HAY_LIDER' using errcode = 'P0001'; end if;

  insert into public.historial_acciones (evento_id, accion, detalle)
    values (p_evento, 'lider.reclamar', jsonb_build_object('grupo', v_numero, 'participante_id', v_yo));
end;
$$;

-- El líder cede el cargo a otro integrante ya vinculado de su grupo. Es inmediato.
create or replace function public.ceder_liderazgo(p_evento uuid, p_nuevo uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid;
  v_grupo uuid;
  v_lider uuid;
  v_numero integer;
begin
  select p.id, p.grupo_id into v_yo, v_grupo
    from public.participantes p
    where p.evento_id = p_evento and p.user_id = auth.uid();
  if v_yo is null then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.eventos where id = p_evento and fase = 'registro') then
    raise exception 'FUERA_DE_FASE' using errcode = 'P0001';
  end if;

  -- Bloquea la fila del grupo para que dos cesiones seguidas no se pisen.
  select lider_id, numero into v_lider, v_numero from public.grupos where id = v_grupo for update;
  if v_lider is distinct from v_yo then raise exception 'NO_ES_LIDER' using errcode = 'P0001'; end if;

  if p_nuevo = v_yo or not exists (
    select 1 from public.participantes p
    where p.id = p_nuevo and p.evento_id = p_evento and p.grupo_id = v_grupo and p.user_id is not null
  ) then
    raise exception 'DESTINO_INVALIDO' using errcode = 'P0001';
  end if;

  update public.grupos set lider_id = p_nuevo where id = v_grupo;
  insert into public.historial_acciones (evento_id, accion, detalle)
    values (p_evento, 'lider.ceder',
            jsonb_build_object('grupo', v_numero, 'de_participante_id', v_yo, 'a_participante_id', p_nuevo));
end;
$$;

-- ---------- Registrar una entrega ya subida al bucket ----------
-- El navegador sube el archivo directo a Storage con una URL firmada (Vercel limita el cuerpo a ~4.5 MB).
-- Después el servidor valida los bytes del PDF y llama a esta función, que revisa permisos y fecha,
-- toma el tamaño REAL del objeto (no el que diga el cliente) y cambia la versión vigente.
-- Devuelve la ruta del archivo anterior (para que el servidor lo borre del bucket) o null.
create or replace function public.registrar_entrega(
  p_evento uuid, p_ruta text, p_nombre_original text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid;
  v_grupo uuid;
  v_numero integer;
  v_tamano bigint;
  v_anterior text;
begin
  select p.id, p.grupo_id into v_yo, v_grupo
    from public.participantes p
    where p.evento_id = p_evento and p.user_id = auth.uid();
  if v_yo is null then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;

  select numero into v_numero from public.grupos where id = v_grupo for update;
  if not public.es_lider_de_grupo(p_evento, v_grupo) then
    raise exception 'NO_ES_LIDER' using errcode = 'P0001';
  end if;
  if not public.entrega_abierta(p_evento) then
    raise exception 'ENTREGA_CERRADA' using errcode = 'P0001';
  end if;

  -- La ruta debe ser de SU grupo: {evento}/{grupo}/{archivo}.pdf
  if p_ruta !~ ('^' || p_evento::text || '/' || v_grupo::text || '/[0-9a-f-]{36}\.pdf$') then
    raise exception 'RUTA_INVALIDA' using errcode = 'P0001';
  end if;

  select (o.metadata ->> 'size')::bigint into v_tamano
    from storage.objects o where o.bucket_id = 'entregas' and o.name = p_ruta;
  if v_tamano is null then raise exception 'ARCHIVO_NO_ENCONTRADO' using errcode = 'P0001'; end if;
  if v_tamano <= 0 or v_tamano > 10485760 then
    raise exception 'ARCHIVO_INVALIDO' using errcode = 'P0001';
  end if;

  select storage_path into v_anterior from public.entregas_grupo where grupo_id = v_grupo and vigente;
  update public.entregas_grupo set vigente = false, storage_path = null
    where grupo_id = v_grupo and vigente;

  insert into public.entregas_grupo (evento_id, grupo_id, subido_por, storage_path, nombre_original, tamano_bytes)
    values (p_evento, v_grupo, v_yo, p_ruta, left(p_nombre_original, 255), v_tamano::integer);

  insert into public.historial_acciones (evento_id, accion, detalle)
    values (p_evento, 'entrega.subir',
            jsonb_build_object('grupo', v_numero, 'participante_id', v_yo, 'tamano_bytes', v_tamano));
  return v_anterior;
end;
$$;

revoke execute on function public.reclamar_liderazgo(uuid) from public, anon;
revoke execute on function public.ceder_liderazgo(uuid, uuid) from public, anon;
revoke execute on function public.registrar_entrega(uuid, text, text) from public, anon;
grant execute on function public.reclamar_liderazgo(uuid) to authenticated;
grant execute on function public.ceder_liderazgo(uuid, uuid) to authenticated;
grant execute on function public.registrar_entrega(uuid, text, text) to authenticated;

-- ---------- Bucket privado y políticas de Storage ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('entregas', 'entregas', false, 10485760, array['application/pdf'])
  on conflict (id) do update
    set public = false, file_size_limit = 10485760, allowed_mime_types = array['application/pdf'];

-- Leen: integrantes del grupo dueño de la carpeta y admins del evento. Nadie más.
create policy entregas_storage_leer on storage.objects for select to authenticated
  using (
    bucket_id = 'entregas' and (
      public.es_de_grupo(public.uuid_o_nulo((storage.foldername(name))[1]),
                         public.uuid_o_nulo((storage.foldername(name))[2]))
      or public.admin_de(public.uuid_o_nulo((storage.foldername(name))[1]))
    )
  );

-- Suben: solo el líder, en la carpeta de su grupo, con la entrega abierta.
create policy entregas_storage_subir on storage.objects for insert to authenticated
  with check (
    bucket_id = 'entregas'
    and public.es_lider_de_grupo(public.uuid_o_nulo((storage.foldername(name))[1]),
                                 public.uuid_o_nulo((storage.foldername(name))[2]))
    and public.entrega_abierta(public.uuid_o_nulo((storage.foldername(name))[1]))
  );

-- Borran: el líder (para limpiar versiones reemplazadas o subidas inválidas) mientras la entrega
-- esté abierta, y un dueño (al eliminar un evento).
create policy entregas_storage_borrar on storage.objects for delete to authenticated
  using (
    bucket_id = 'entregas' and (
      (public.es_lider_de_grupo(public.uuid_o_nulo((storage.foldername(name))[1]),
                                public.uuid_o_nulo((storage.foldername(name))[2]))
       and public.entrega_abierta(public.uuid_o_nulo((storage.foldername(name))[1]))
       -- El PDF vigente no se borra a mano: solo se reemplaza (registrar_entrega).
       and not exists (select 1 from public.entregas_grupo e where e.storage_path = name and e.vigente))
      or public.es_dueno()
    )
  );
