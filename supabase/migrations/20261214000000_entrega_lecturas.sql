-- NUEVO-09: lecturas para las pantallas de la entrega (participante y admin).
-- Son security definer con revisión explícita porque un participante no puede leer
-- directo a sus compañeros (participantes_select) y aquí necesita sus nombres.

-- Mi grupo: quiénes son, quién es líder y quiénes ya vincularon su cuenta (candidatos a recibir el cargo).
create or replace function public.mi_equipo_entrega(p_evento uuid)
returns table (
  participante_id uuid, grupo_id uuid, nombre text, soy_yo boolean, es_lider boolean, vinculado boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_grupo uuid;
begin
  select p.grupo_id into v_grupo
    from public.participantes p where p.evento_id = p_evento and p.user_id = auth.uid();
  if v_grupo is null then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;

  return query
    select p.id, p.grupo_id, p.nombre, p.user_id = auth.uid(), g.lider_id = p.id, p.user_id is not null
    from public.participantes p
    join public.grupos g on g.id = p.grupo_id
    where p.grupo_id = v_grupo
    order by p.nombre;
end;
$$;

-- Versiones del PDF de mi grupo (la vigente primero, luego las reemplazadas).
create or replace function public.mis_entregas(p_evento uuid)
returns table (
  id uuid, nombre_original text, tamano_bytes integer, vigente boolean,
  creado_en timestamptz, subido_por_nombre text
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_grupo uuid;
begin
  select p.grupo_id into v_grupo
    from public.participantes p where p.evento_id = p_evento and p.user_id = auth.uid();
  if v_grupo is null then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;

  return query
    select e.id, e.nombre_original, e.tamano_bytes, e.vigente, e.creado_en, p.nombre
    from public.entregas_grupo e
    left join public.participantes p on p.id = e.subido_por
    where e.grupo_id = v_grupo
    order by e.vigente desc, e.creado_en desc;
end;
$$;

-- Admin: una fila por grupo con su líder y su entrega vigente (para la tabla "Entregas").
create or replace function public.listar_entregas_admin(p_evento uuid)
returns table (
  grupo integer, lider_nombre text, entrega_id uuid, nombre_original text,
  tamano_bytes integer, subido_por_nombre text, subido_en timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.admin_de(p_evento) then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;

  return query
    select g.numero, l.nombre, e.id, e.nombre_original, e.tamano_bytes, s.nombre, e.creado_en
    from public.grupos g
    left join public.participantes l on l.id = g.lider_id
    left join public.entregas_grupo e on e.grupo_id = g.id and e.vigente
    left join public.participantes s on s.id = e.subido_por
    where g.evento_id = p_evento
    order by g.numero;
end;
$$;

revoke execute on function public.mi_equipo_entrega(uuid) from public, anon;
revoke execute on function public.mis_entregas(uuid) from public, anon;
revoke execute on function public.listar_entregas_admin(uuid) from public, anon;
grant execute on function public.mi_equipo_entrega(uuid) to authenticated;
grant execute on function public.mis_entregas(uuid) to authenticated;
grant execute on function public.listar_entregas_admin(uuid) to authenticated;
