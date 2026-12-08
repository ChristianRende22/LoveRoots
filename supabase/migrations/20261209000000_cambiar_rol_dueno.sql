-- Un dueño puede hacer dueño a un admin, o volver admin a un dueño (NUEVO-03: "los dueños",
-- sin límite de cantidad). Regla: nunca puede quedar cero dueños.
--
-- Va por RPC y no por un UPDATE con RLS porque la regla mira OTRAS filas (cuántos dueños quedan)
-- y hay que bloquearlas para que dos dueños no se quiten el rol uno al otro al mismo tiempo.
-- SECURITY DEFINER: la tabla no tiene política de UPDATE; la función valida es_dueno() adentro.
create or replace function public.cambiar_rol_dueno(p_id uuid, p_es_dueno boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_actual boolean;
begin
  if not public.es_dueno() then raise exception 'NO_AUTORIZADO' using errcode = 'P0001'; end if;

  -- Bloquea a todos los dueños: serializa los cambios de rol concurrentes.
  perform 1 from public.administradores where es_dueno for update;

  select es_dueno into v_actual from public.administradores where id = p_id for update;
  if not found then raise exception 'NO_EXISTE' using errcode = 'P0001'; end if;
  if v_actual = p_es_dueno then return; end if;

  if not p_es_dueno
     and (select count(*) from public.administradores where es_dueno) <= 1 then
    raise exception 'ULTIMO_DUENO' using errcode = 'P0001';
  end if;

  update public.administradores set es_dueno = p_es_dueno where id = p_id;
end;
$$;

revoke execute on function public.cambiar_rol_dueno(uuid, boolean) from public, anon;
grant execute on function public.cambiar_rol_dueno(uuid, boolean) to authenticated;
