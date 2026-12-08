-- Permisos de tabla para el rol `authenticated`.
--
-- En local (y en proyectos viejos de Supabase) las tablas nuevas de `public` heredan GRANTs
-- por defecto para anon/authenticated. Los proyectos nuevos en la nube ya no: sin estos
-- GRANTs, cualquier consulta falla con "permission denied for table ...", ANTES de que RLS
-- llegue a evaluar nada. RLS sigue siendo quien decide qué filas ve y toca cada quien.
--
-- Solo se otorga lo que tiene una política de RLS detrás. `anon` sigue sin nada.
-- Primero se limpia todo, para que local (que traía GRANTs de más) y la nube queden iguales.

revoke all on all tables in schema public from authenticated;

grant select, insert, update, delete on public.administradores to authenticated;
grant select, insert, update, delete on public.eventos          to authenticated;
grant select, insert, update, delete on public.grupos           to authenticated;
grant select, insert, update, delete on public.participantes    to authenticated;
-- Se escriben solo por funciones security definer (enviar_evaluacion, eliminar_participante).
grant select                         on public.evaluaciones     to authenticated;
-- Bitácora: se agrega y se lee, nunca se edita ni se borra.
grant select, insert                 on public.historial_acciones to authenticated;

-- historial_acciones.id es identity: el insert necesita usar su secuencia.
grant usage on all sequences in schema public to authenticated;
