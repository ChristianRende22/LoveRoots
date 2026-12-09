-- Tests pgTAP de la migración 2: admins por correo, edición de participantes, líder y correos.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

-- El seed local trae sus propios eventos, dueños, participantes y evaluaciones, y estos tests
-- cuentan filas. Se parte de cero; todo se deshace con el rollback del final.
delete from public.eventos where true;
delete from public.administradores where true;
delete from auth.users where true;

select plan(21);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d0', 'duena@test.com'),
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.com'),
  ('00000000-0000-0000-0000-0000000000a9', 'nuevo.admin@test.com'),
  ('00000000-0000-0000-0000-000000000001', 'ana@test.com'),
  ('00000000-0000-0000-0000-000000000002', 'camila@test.com');

insert into public.administradores (user_id, correo, carnet, es_dueno) values
  ('00000000-0000-0000-0000-0000000000d0', 'duena@test.com', '19990001', true),
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.com', '19990002', false);

-- Simula el JWT de Supabase: id del usuario y su correo.
create function pg_temp.como(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'email', (select email from auth.users where id = p_user))::text, true);
  execute 'set local role authenticated';
end $$;

-- ---------- Administradores ----------
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select throws_ok(
  $$ insert into public.administradores (correo, carnet) values ('otro@test.com', '19990003') $$,
  '42501', null, 'un admin que no es dueño no agrega admins');

reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000d0');
select lives_ok(
  $$ insert into public.administradores (correo, carnet) values ('nuevo.admin@test.com', '19990009') $$,
  'la dueña agrega un admin solo con correo y carnet');
select throws_ok(
  $$ insert into public.administradores (correo, carnet, es_dueno) values ('x@test.com', '19990010', true) $$,
  '42501', null, 'desde la app no se crean dueños');
delete from public.administradores where correo = 'duena@test.com';
select is((select count(*)::int from public.administradores where es_dueno), 1, 'no se puede borrar a un dueño');

reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000a9');
select ok(public.es_admin(), 'el admin nuevo es reconocido por su correo antes de vincular su cuenta');
select public.registrar_ingreso_admin('Nuevo Admin');
reset role;
select is((select user_id from public.administradores where correo = 'nuevo.admin@test.com'),
  '00000000-0000-0000-0000-0000000000a9'::uuid, 'al entrar, su cuenta queda vinculada');
select is((select nombre from public.administradores where correo = 'nuevo.admin@test.com'),
  'Nuevo Admin', 'y se guarda su nombre de Google');

-- ---------- Participantes ----------
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
insert into public.eventos (id, nombre, descripcion) values
  ('22222222-2222-2222-2222-222222222222', 'Enero 2027', 'Fase 3');
insert into public.historial_acciones (accion) values ('prueba');
select is((select actor_correo from public.historial_acciones where accion = 'prueba'), 'admin@test.com',
  'el historial guarda el correo de quien actuó');

select isnt(public.guardar_participante('22222222-2222-2222-2222-222222222222', null, '20230418', 'Ana López', 4),
  null, 'agrega a Ana (crea el grupo 4)');
select isnt(public.guardar_participante('22222222-2222-2222-2222-222222222222', null, '20230112', 'Camila Rojas', 4),
  null, 'agrega a Camila');
select throws_ok(
  $$ select public.guardar_participante('22222222-2222-2222-2222-222222222222', null, '20230418', 'Ana Copia', 1) $$,
  '23505', null, 'no se repite el carnet en el evento');

update public.eventos set fase = 'registro' where id = '22222222-2222-2222-2222-222222222222';
reset role;
select pg_temp.como('00000000-0000-0000-0000-000000000001');
select public.vincular_carnet('22222222-2222-2222-2222-222222222222', '20230418');
reset role;
select pg_temp.como('00000000-0000-0000-0000-000000000002');
select public.vincular_carnet('22222222-2222-2222-2222-222222222222', '20230112');

reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
create temp table ana as select id from public.participantes where carnet = '20230418';
grant select on ana to authenticated;

select throws_ok(
  $$ select public.guardar_participante('22222222-2222-2222-2222-222222222222', (select id from ana), '20239999', 'Ana López', 4) $$,
  'P0001', 'CARNET_VINCULADO', 'no se cambia el carnet de alguien ya vinculado');
select lives_ok(
  $$ select public.guardar_participante('22222222-2222-2222-2222-222222222222', (select id from ana), '20230418', 'Ana Lucía López', 4) $$,
  'sí se corrige el nombre');

select lives_ok($$ select public.asignar_lider((select id from ana)) $$, 'Ana queda como líder');
select results_eq(
  $$ select nombre, grupo, vinculado, es_lider, tiene_envios from public.listar_participantes_admin('22222222-2222-2222-2222-222222222222') where carnet = '20230418' $$,
  $$ values ('Ana Lucía López'::text, 4, true, true, false) $$,
  'la lista muestra grupo, vinculación, liderazgo y envíos');

update public.eventos set fecha_limite = now() + interval '3 days', fase = 'evaluacion'
  where id = '22222222-2222-2222-2222-222222222222';
select is((select count(*)::int from public.destinatarios_correo('22222222-2222-2222-2222-222222222222', true)), 2,
  'al abrir la evaluación, ambas tienen pendientes');

reset role;
select pg_temp.como('00000000-0000-0000-0000-000000000001');
select public.enviar_evaluacion('22222222-2222-2222-2222-222222222222', (select id from ana),
  9::smallint, 9::smallint, 9::smallint, 9::smallint, 9::smallint, repeat('a', 30), repeat('b', 30));
select public.enviar_evaluacion('22222222-2222-2222-2222-222222222222',
  (select participante_id from public.mis_companeros('22222222-2222-2222-2222-222222222222') where not soy_yo),
  8::smallint, 8::smallint, 8::smallint, 8::smallint, 8::smallint, repeat('a', 30), repeat('b', 30));
select throws_ok($$ select * from public.destinatarios_correo('22222222-2222-2222-2222-222222222222', true) $$,
  'P0001', 'NO_AUTORIZADO', 'un participante no ve correos de nadie');

reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select results_eq($$ select correo from public.destinatarios_correo('22222222-2222-2222-2222-222222222222', true) $$,
  $$ values ('camila@test.com'::text) $$, 'Ana completó: solo Camila queda como pendiente');

select throws_ok($$ select public.eliminar_participante((select id from ana)) $$,
  'P0001', 'NO_AUTORIZADO', 'un admin no elimina participantes');

reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000d0');
select lives_ok($$ select public.eliminar_participante((select id from ana)) $$,
  'la dueña elimina a Ana aunque tenga envíos');
reset role;
select is((select count(*)::int from public.evaluaciones where evento_id = '22222222-2222-2222-2222-222222222222'), 0,
  'se descartan las evaluaciones que Ana dio y recibió (RF-21)');

select * from finish();
rollback;
